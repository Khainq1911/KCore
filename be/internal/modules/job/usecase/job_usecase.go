package usecase

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"github.com/google/uuid"
	"github.com/xuri/excelize/v2"
	"io"
	"personal-life/internal/models"
	"personal-life/internal/modules/job/domain"
	"personal-life/internal/modules/job/mapper"
	"strconv"
	"strings"
	"time"
)

type jobUsecase struct{ repo domain.Repository }

func NewJobUsecase(repo domain.Repository) domain.Usecase { return &jobUsecase{repo: repo} }
func validate(s models.JobStatus, p models.JobPriority) error {
	if s != "" && s != models.JobStatusPending && s != models.JobStatusInProgress && s != models.JobStatusCompleted && s != models.JobStatusCancelled {
		return errors.New("invalid job status")
	}
	if p != "" && p != models.JobPriorityLow && p != models.JobPriorityMedium && p != models.JobPriorityHigh && p != models.JobPriorityUrgent {
		return errors.New("invalid job priority")
	}
	return nil
}
func (u *jobUsecase) Create(ctx context.Context, req *domain.CreateJobRequest, userID uuid.UUID) (*domain.JobResponse, error) {
	status := req.Status
	if status == "" {
		status = models.JobStatusPending
	}
	priority := req.Priority
	if priority == "" {
		priority = models.JobPriorityMedium
	}
	if err := validate(status, priority); err != nil {
		return nil, err
	}
	if !req.EndTime.After(req.StartTime) {
		return nil, errors.New("end_time must be after start_time")
	}
	if req.AlertBeforeMinutes != nil && *req.AlertBeforeMinutes < 0 {
		return nil, errors.New("alert_before_minutes must be non-negative")
	}
	alert := false
	if req.AlertEnable != nil {
		alert = *req.AlertEnable
	}
	var completedAt *time.Time
	if status == models.JobStatusCompleted {
		now := time.Now()
		completedAt = &now
	}
	j := &models.Job{Name: req.Name, Code: req.Code, Description: req.Description, Status: status, Priority: priority, StartTime: req.StartTime, EndTime: req.EndTime, AlertEnable: alert, AlertBeforeMinutes: req.AlertBeforeMinutes, CompletedAt: completedAt, CreatedBy: userID}
	if err := u.repo.Create(ctx, j); err != nil {
		return nil, err
	}
	return mapper.ToResponse(j), nil
}
func (u *jobUsecase) GetByID(ctx context.Context, id, userID uuid.UUID) (*domain.JobResponse, error) {
	j, e := u.repo.GetByID(ctx, id, userID)
	if e != nil {
		return nil, e
	}
	return mapper.ToResponse(j), nil
}
func (u *jobUsecase) GetAll(ctx context.Context, f *domain.JobFilter, userID uuid.UUID) (*domain.PageResponse, error) {
	items, total, e := u.repo.GetAll(ctx, f, userID)
	if e != nil {
		return nil, e
	}
	page, limit := 1, 10
	if f != nil {
		page = f.Page
		limit = f.Limit
	}
	return &domain.PageResponse{Items: mapper.ToResponseList(items), Total: total, Page: page, Limit: limit}, nil
}
func (u *jobUsecase) Update(ctx context.Context, id uuid.UUID, req *domain.UpdateJobRequest, userID uuid.UUID) (*domain.JobResponse, error) {
	j, e := u.repo.GetByID(ctx, id, userID)
	if e != nil {
		return nil, e
	}
	previousStatus := j.Status
	if req.Name != "" {
		j.Name = req.Name
	}
	if req.Code != "" {
		j.Code = req.Code
	}
	j.Description = req.Description
	if req.Status != nil {
		j.Status = *req.Status
		if j.Status == models.JobStatusCompleted && previousStatus != models.JobStatusCompleted {
			now := time.Now()
			j.CompletedAt = &now
		} else if j.Status != models.JobStatusCompleted && previousStatus == models.JobStatusCompleted {
			j.CompletedAt = nil
		}
	}
	if req.Priority != nil {
		j.Priority = *req.Priority
	}
	if req.StartTime != nil {
		j.StartTime = *req.StartTime
		j.AlertSentAt = nil
	}
	if req.EndTime != nil {
		j.EndTime = *req.EndTime
		j.AlertSentAt = nil
	}
	if req.AlertEnable != nil {
		j.AlertEnable = *req.AlertEnable
		j.AlertSentAt = nil
	}
	if req.AlertBeforeMinutes != nil {
		if j.AlertBeforeMinutes == nil || *j.AlertBeforeMinutes != *req.AlertBeforeMinutes {
			j.AlertSentAt = nil
		}
		j.AlertBeforeMinutes = req.AlertBeforeMinutes
	}
	if req.CompletedAt != nil {
		j.CompletedAt = req.CompletedAt
	}
	if e = validate(j.Status, j.Priority); e != nil {
		return nil, e
	}
	if !j.EndTime.After(j.StartTime) {
		return nil, errors.New("end_time must be after start_time")
	}
	if j.AlertBeforeMinutes != nil && *j.AlertBeforeMinutes < 0 {
		return nil, errors.New("alert_before_minutes must be non-negative")
	}
	if e = u.repo.Update(ctx, j, userID); e != nil {
		return nil, e
	}
	return mapper.ToResponse(j), nil
}
func (u *jobUsecase) Delete(ctx context.Context, id, userID uuid.UUID) error {
	return u.repo.Delete(ctx, id, userID)
}

func (u *jobUsecase) ExportTemplate(ctx context.Context, w io.Writer) error {
	f := excelize.NewFile()
	defer f.Close()
	sheet := f.GetSheetName(0)
	headers := []string{"Tên công việc", "Thời gian bắt đầu", "Thời gian kết thúc", "Mức độ ưu tiên (1-4)", "Trạng thái", "Có thông báo (1/0)", "Thời gian thông báo (phút)", "Mô tả"}
	for i, h := range headers {
		_ = f.SetCellValue(sheet, fmt.Sprintf("%c1", 'A'+i), h)
	}
	_ = f.SetCellValue(sheet, "A2", "Ví dụ: Họp nhóm")
	startExample := time.Date(2026, 9, 10, 9, 0, 0, 0, time.Local)
	endExample := time.Date(2026, 9, 10, 10, 0, 0, 0, time.Local)
	_ = f.SetCellValue(sheet, "B2", startExample)
	_ = f.SetCellValue(sheet, "C2", endExample)
	dateTimeFormat := "dd/mm/yyyy hh:mm:ss"
	dateTimeStyle, err := f.NewStyle(&excelize.Style{CustomNumFmt: &dateTimeFormat})
	if err != nil {
		return err
	}
	_ = f.SetCellStyle(sheet, "B2", "C2", dateTimeStyle)
	_ = f.SetCellValue(sheet, "D2", 2)
	_ = f.SetCellValue(sheet, "E2", "pending")
	_ = f.SetCellValue(sheet, "F2", 1)
	_ = f.SetCellValue(sheet, "G2", 15)
	_ = f.SetCellValue(sheet, "H2", "Mô tả ví dụ")
	_ = f.SetColWidth(sheet, "A", "H", 24)
	guide := "Hướng dẫn"
	_, _ = f.NewSheet(guide)
	for row, value := range []string{"HƯỚNG DẪN IMPORT CÔNG VIỆC", "Xóa dòng ví dụ trước khi import.", "Ưu tiên: 1 = Thấp, 2 = Trung bình, 3 = Cao, 4 = Khẩn cấp.", "Trạng thái mặc định: pending (Chờ xử lý).", "Có thông báo: 1 = Có, 0 = Không. Nếu Có và để trống thời gian, mặc định 15 phút.", "Thời gian dùng định dạng dd/MM/yyyy HH:mm:ss; công việc không được giao nhau."} {
		_ = f.SetCellValue(guide, fmt.Sprintf("A%d", row+1), value)
	}
	_ = f.SetColWidth(guide, "A", "A", 110)
	sheetIndex, _ := f.GetSheetIndex(guide)
	f.SetActiveSheet(sheetIndex)
	var buf bytes.Buffer
	if err := f.Write(&buf); err != nil {
		return err
	}
	_, err = w.Write(buf.Bytes())
	return err
}

func parseImportTime(value string) (time.Time, error) {
	value = strings.TrimSpace(value)
	for _, layout := range []string{
		"2006-01-02 15:04",
		"2006-01-02 15:04:05",
		"02/01/2006 15:04",
		"02/01/2006 15:04:05",
		"1/2/2006 3:04:05 PM",
		"1/2/2006 3:04 PM",
		time.RFC3339,
	} {
		if t, err := time.ParseInLocation(layout, value, time.Local); err == nil {
			return t, nil
		}
	}
	if n, err := strconv.ParseFloat(value, 64); err == nil {
		return excelize.ExcelDateToTime(n, false)
	}
	return time.Time{}, errors.New("định dạng thời gian không hợp lệ")
}

func importPriority(value string) (models.JobPriority, error) {
	n, err := strconv.Atoi(strings.TrimSpace(value))
	if err != nil || n < 1 || n > 4 {
		return "", errors.New("mức độ ưu tiên phải là 1, 2, 3 hoặc 4")
	}
	return []models.JobPriority{"low", "medium", "high", "urgent"}[n-1], nil
}

func (u *jobUsecase) Import(ctx context.Context, r io.Reader, userID uuid.UUID) (int, error) {
	f, err := excelize.OpenReader(r)
	if err != nil {
		return 0, errors.New("file Excel không hợp lệ")
	}
	defer f.Close()
	rows, err := f.GetRows(f.GetSheetName(0))
	if err != nil {
		return 0, err
	}
	if len(rows) < 2 {
		return 0, errors.New("file không có dữ liệu công việc")
	}
	jobs := make([]models.Job, 0, len(rows)-1)
	for rowNo, row := range rows[1:] {
		line := rowNo + 2
		cell := func(index int) string {
			if index < len(row) {
				return strings.TrimSpace(row[index])
			}
			return ""
		}
		if cell(0) == "" {
			return 0, fmt.Errorf("dòng %d: tên công việc là bắt buộc", line)
		}
		start, e := parseImportTime(cell(1))
		if e != nil {
			return 0, fmt.Errorf("dòng %d: thời gian bắt đầu không hợp lệ", line)
		}
		end, e := parseImportTime(cell(2))
		if e != nil || !end.After(start) {
			return 0, fmt.Errorf("dòng %d: thời gian kết thúc phải sau thời gian bắt đầu", line)
		}
		priority, e := importPriority(cell(3))
		if e != nil {
			return 0, fmt.Errorf("dòng %d: %w", line, e)
		}
		status := cell(4)
		if status == "" || status == "Chờ xử lý" {
			status = "pending"
		}
		if e = validate(models.JobStatus(status), priority); e != nil {
			return 0, fmt.Errorf("dòng %d: trạng thái không hợp lệ", line)
		}
		alertValue := cell(5)
		if alertValue == "" {
			alertValue = "0"
		}
		if alertValue != "0" && alertValue != "1" {
			return 0, fmt.Errorf("dòng %d: Có thông báo chỉ nhận 0 hoặc 1", line)
		}
		alert := alertValue == "1"
		var before *int
		if alert {
			n := 15
			if cell(6) != "" {
				n, e = strconv.Atoi(cell(6))
				if e != nil || n < 0 {
					return 0, fmt.Errorf("dòng %d: thời gian thông báo không hợp lệ", line)
				}
			}
			before = &n
		}
		jobs = append(jobs, models.Job{ID: uuid.New(), Name: cell(0), Code: fmt.Sprintf("JOB-%s-%s", time.Now().Format("20060102150405"), strings.ToUpper(uuid.NewString()[:8])), Description: cell(7), Status: models.JobStatus(status), Priority: priority, StartTime: start, EndTime: end, AlertEnable: alert, AlertBeforeMinutes: before, CreatedBy: userID})
	}
	if err = u.repo.Import(ctx, jobs, userID); err != nil {
		return 0, err
	}
	return len(jobs), nil
}
