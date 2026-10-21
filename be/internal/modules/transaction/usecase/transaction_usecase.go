package usecase

import (
	"context"
	"errors"
	"log"
	"personal-life/internal/models"
	accountDomain "personal-life/internal/modules/account/domain"
	categoryDomain "personal-life/internal/modules/category/domain"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	"personal-life/internal/modules/transaction/domain"
	"personal-life/internal/modules/transaction/mapper"
	userDomain "personal-life/internal/modules/user/domain"
	"personal-life/internal/shared/mail"
	"personal-life/internal/shared/minio"
	"time"

	"github.com/google/uuid"
)

type transactionUsecase struct {
	txRepo          domain.TransactionRepository
	categoryRepo    categoryDomain.CategoryRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
	accountRepo     accountDomain.AccountRepository
	userRepo        userDomain.UserRepository
	minioService    *minio.MinioService
	mailService     *mail.Service
}

func NewTransactionUsecase(
	txRepo domain.TransactionRepository,
	categoryRepo categoryDomain.CategoryRepository,
	groupMemberRepo groupMemberDomain.GroupMemberRepository,
	accountRepo accountDomain.AccountRepository,
	userRepo userDomain.UserRepository,
	minioService *minio.MinioService,
	mailService *mail.Service,
) domain.TransactionUsecase {
	return &transactionUsecase{
		txRepo:          txRepo,
		categoryRepo:    categoryRepo,
		groupMemberRepo: groupMemberRepo,
		accountRepo:     accountRepo,
		userRepo:        userRepo,
		minioService:    minioService,
		mailService:     mailService,
	}
}

func (u *transactionUsecase) CreateTransaction(ctx context.Context, req *domain.CreateTransactionRequestDTO, currentUserID uuid.UUID) (*domain.TransactionResponseDTO, error) {
	// Validate category if provided
	var category *models.Category
	if req.CategoryID != nil && *req.CategoryID != uuid.Nil {
		var err error
		category, err = u.categoryRepo.GetByID(ctx, *req.CategoryID)
		if err != nil || category == nil {
			return nil, errors.New("category not found")
		}
	}

	if req.OwnerType == models.OwnerTypeGroup {
		if req.GroupID == nil {
			return nil, errors.New("group_id is required for group transactions")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *req.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
		if category != nil {
			if category.OwnerType != models.OwnerTypeGroup || category.GroupID == nil || *category.GroupID != *req.GroupID {
				return nil, errors.New("selected category does not belong to this group")
			}
		}
		req.UserID = nil
	} else {
		req.OwnerType = models.OwnerTypeUser
		req.UserID = &currentUserID
		req.GroupID = nil

		if category != nil {
			if category.OwnerType != models.OwnerTypeUser || (category.UserID != nil && *category.UserID != currentUserID && category.CreatedBy != currentUserID) {
				return nil, errors.New("selected category does not belong to your personal account")
			}
		}
	}

	// Validate account (required)
	if req.AccountID == uuid.Nil {
		return nil, errors.New("account is required for transaction")
	}

	account, err := u.accountRepo.GetByID(ctx, req.AccountID)
	if err != nil || account == nil {
		return nil, errors.New("account not found")
	}
	if account.UserID != currentUserID {
		return nil, errors.New("selected account does not belong to you")
	}
	if !account.IsActive {
		return nil, errors.New("selected account is not active")
	}

	// Check balance when transaction deducts from account
	isDeduction := false
	switch req.Type {
	case models.TransactionTypeExpense, models.TransactionTypeTransfer, models.TransactionTypeGroupDeposit, models.TransactionTypeGoalDeposit, models.TransactionTypeAdjustment:
		isDeduction = true
	default:
		if req.Type != models.TransactionTypeIncome && req.Type != models.TransactionTypeRefund {
			isDeduction = true
		}
	}

	if isDeduction && account.CurrentBalance < req.Amount {
		return nil, errors.New("insufficient account balance: transaction amount exceeds current balance")
	}

	tx := mapper.ToTransaction(req, currentUserID)
	if tx.ID == uuid.Nil {
		tx.ID = uuid.New()
	}
	documents, err := u.transactionDocuments(tx.ID, req.Documents)
	if err != nil {
		return nil, err
	}
	err = u.txRepo.Create(ctx, tx, documents)
	if err != nil {
		u.cleanupUploadedFiles(ctx, documents)
		return nil, err
	}

	tx.Category = category
	tx.Documents = documents
	response := mapper.ToTransactionResponse(tx)
	u.sendTransactionCreatedEmail(ctx, currentUserID, response)
	return response, nil
}

func (u *transactionUsecase) sendTransactionCreatedEmail(ctx context.Context, userID uuid.UUID, transaction *domain.TransactionResponseDTO) {
	if u.mailService == nil || u.userRepo == nil || transaction == nil {
		return
	}

	user, err := u.userRepo.GetByID(ctx, userID)
	if err != nil || user == nil || user.Email == "" {
		log.Printf("transaction email skipped for user %s: user email not found: %v", userID, err)
		return
	}

	err = u.mailService.Send(ctx, mail.Email{
		To:       []string{user.Email},
		Subject:  "Transaction created: " + transaction.Name,
		Template: "transaction_created.html",
		Data: map[string]any{
			"UserName":        user.Name,
			"TransactionName": transaction.Name,
			"TransactionType": transaction.Type,
			"Amount":          transaction.Amount,
			"Currency":        transaction.Currency,
			"TransactionDate": transaction.TransactionDate,
			"Description":     transaction.Description,
		},
	})
	if err != nil {
		log.Printf("failed to send transaction email to %s: %v", user.Email, err)
	}
}

func (u *transactionUsecase) cleanupUploadedFiles(ctx context.Context, documents []models.Document) {
	if u.minioService == nil {
		return
	}
	for _, document := range documents {
		_ = u.minioService.DeleteFile(ctx, document.ObjectName)
	}
}

func (u *transactionUsecase) transactionDocuments(transactionID uuid.UUID, input []domain.TransactionDocumentDTO) ([]models.Document, error) {
	documents := make([]models.Document, 0, len(input))
	for _, file := range input {
		if file.ID != nil {
			return nil, errors.New("new transaction documents cannot contain an id")
		}
		if file.ObjectName == "" || file.URL == "" || file.FileName == "" || file.ContentType == "" {
			return nil, errors.New("invalid transaction document metadata")
		}
		size := file.Size
		bucketName := file.BucketName
		if bucketName == "" && u.minioService != nil {
			bucketName = u.minioService.BucketName
		}
		documents = append(documents, models.Document{
			OwnerID: transactionID, DocumentTypeID: models.TransactionReceiptDocumentTypeID,
			Name: file.FileName, Code: "TXFILE-" + uuid.NewString(), Status: models.StatusActive,
			Description: file.ContentType, BucketName: bucketName, ObjectName: file.ObjectName,
			Link: file.URL, FileSize: &size,
		})
	}
	return documents, nil
}

func (u *transactionUsecase) GetTransactionByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.TransactionResponseDTO, error) {
	tx, err := u.txRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	switch tx.OwnerType {
	case models.OwnerTypeUser:
		if (tx.UserID != nil && *tx.UserID != currentUserID) && tx.CreatedBy != currentUserID {
			return nil, errors.New("access denied to this transaction")
		}
	case models.OwnerTypeGroup:
		if tx.GroupID != nil {
			member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *tx.GroupID, currentUserID)
			if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
				return nil, errors.New("access denied to this group transaction")
			}
		}
	}

	res := mapper.ToTransactionResponse(tx)
	if u.minioService != nil && res != nil {
		for i := range res.Documents {
			if res.Documents[i].ObjectName != "" {
				if presignedURL, err := u.minioService.GetPresignedURL(ctx, res.Documents[i].ObjectName, 24*time.Hour); err == nil && presignedURL != "" {
					res.Documents[i].URL = presignedURL
				}
			}
		}
	}

	return res, nil
}

func (u *transactionUsecase) GetAllTransactions(ctx context.Context, filter *domain.TransactionFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedTransactionResponseDTO, error) {
	if filter != nil && filter.GroupID != "" {
		groupUUID, err := uuid.Parse(filter.GroupID)
		if err != nil {
			return nil, errors.New("invalid group_id")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, groupUUID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}

	transactions, total, err := u.txRepo.GetAll(ctx, filter, currentUserID)
	if err != nil {
		return nil, err
	}

	page := 1
	limit := 10
	if filter != nil {
		if filter.Page > 0 {
			page = filter.Page
		}
		if filter.Limit > 0 {
			limit = filter.Limit
		}
	}

	return &domain.PaginatedTransactionResponseDTO{
		Items: mapper.ToTransactionResponseList(transactions),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *transactionUsecase) UpdateTransaction(ctx context.Context, id uuid.UUID, req *domain.UpdateTransactionRequestDTO, currentUserID uuid.UUID) (*domain.TransactionResponseDTO, error) {
	tx, err := u.txRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	// Permission checks
	switch tx.OwnerType {
	case models.OwnerTypeUser:
		if (tx.UserID != nil && *tx.UserID != currentUserID) && tx.CreatedBy != currentUserID {
			return nil, errors.New("only transaction owner can update this transaction")
		}
	case models.OwnerTypeGroup:
		if tx.GroupID == nil {
			return nil, errors.New("invalid group transaction")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *tx.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}
	if tx.Status == models.TransactionStatusCompleted {
		return nil, errors.New("completed transactions cannot be updated")
	}

	// If category is changing, validate category
	if req.CategoryID != nil {
		if *req.CategoryID == uuid.Nil {
			tx.CategoryID = nil
			tx.Category = nil
		} else if tx.CategoryID == nil || *req.CategoryID != *tx.CategoryID {
			newCategory, err := u.categoryRepo.GetByID(ctx, *req.CategoryID)
			if err != nil || newCategory == nil {
				return nil, errors.New("category not found")
			}
			if tx.OwnerType == models.OwnerTypeGroup {
				if newCategory.OwnerType != models.OwnerTypeGroup || newCategory.GroupID == nil || *newCategory.GroupID != *tx.GroupID {
					return nil, errors.New("selected category does not belong to this group")
				}
			} else {
				if newCategory.OwnerType != models.OwnerTypeUser || (newCategory.UserID != nil && *newCategory.UserID != currentUserID && newCategory.CreatedBy != currentUserID) {
					return nil, errors.New("selected category does not belong to your personal account")
				}
			}
			tx.CategoryID = req.CategoryID
			tx.Category = newCategory
		}
	}

	if req.Name != "" {
		tx.Name = req.Name
	}
	if req.Status != "" {
		tx.Status = req.Status
	}
	if req.Description != "" {
		tx.Description = req.Description
	}
	if req.Type != "" {
		tx.Type = req.Type
	}
	if req.Amount != nil {
		tx.Amount = *req.Amount
	}
	if req.AccountID != nil && *req.AccountID != uuid.Nil {
		tx.AccountID = req.AccountID
	}
	if req.CardID != nil {
		if *req.CardID == uuid.Nil {
			tx.CardID = nil
		} else {
			tx.CardID = req.CardID
		}
	}

	err = u.txRepo.Update(ctx, tx)
	if err != nil {
		return nil, err
	}

	if req.Documents != nil {
		keepIDs := make([]uuid.UUID, 0)
		newDocuments := make([]models.Document, 0)
		for _, file := range req.Documents {
			if file.ID != nil {
				keepIDs = append(keepIDs, *file.ID)
				continue
			}
			created, buildErr := u.transactionDocuments(tx.ID, []domain.TransactionDocumentDTO{file})
			if buildErr != nil {
				return nil, buildErr
			}
			newDocuments = append(newDocuments, created...)
		}
		removed, docErr := u.txRepo.DeleteDocuments(ctx, tx.ID, keepIDs)
		if docErr != nil {
			u.cleanupUploadedFiles(ctx, newDocuments)
			return nil, docErr
		}
		if docErr = u.txRepo.CreateDocuments(ctx, newDocuments); docErr != nil {
			u.cleanupUploadedFiles(ctx, newDocuments)
			return nil, docErr
		}
		if u.minioService != nil {
			for _, document := range removed {
				_ = u.minioService.DeleteFile(ctx, document.ObjectName)
			}
		}
		tx.Documents, _ = u.txRepo.ListDocuments(ctx, tx.ID)
	}

	res := mapper.ToTransactionResponse(tx)
	if u.minioService != nil && res != nil {
		for i := range res.Documents {
			if res.Documents[i].ObjectName != "" {
				if presignedURL, err := u.minioService.GetPresignedURL(ctx, res.Documents[i].ObjectName, 24*time.Hour); err == nil && presignedURL != "" {
					res.Documents[i].URL = presignedURL
				}
			}
		}
	}

	return res, nil
}

func (u *transactionUsecase) DeleteTransaction(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	tx, err := u.txRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	// Permission checks
	switch tx.OwnerType {
	case models.OwnerTypeUser:
		if (tx.UserID != nil && *tx.UserID != currentUserID) && tx.CreatedBy != currentUserID {
			return errors.New("only transaction owner can delete this transaction")
		}
	case models.OwnerTypeGroup:
		if tx.GroupID == nil {
			return errors.New("invalid group transaction")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *tx.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return errors.New("you are not an active member of this group")
		}
	}
	if tx.Status == models.TransactionStatusCompleted {
		return errors.New("completed transactions cannot be deleted")
	}

	removed, err := u.txRepo.DeleteDocuments(ctx, id, nil)
	if err != nil {
		return err
	}
	if err := u.txRepo.Delete(ctx, id); err != nil {
		return err
	}
	if u.minioService != nil {
		for _, document := range removed {
			_ = u.minioService.DeleteFile(ctx, document.ObjectName)
		}
	}
	return nil
}

