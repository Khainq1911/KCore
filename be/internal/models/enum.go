package models

// OwnerType represents the type of owner for a category
type OwnerType string

const (
	OwnerTypeUser  OwnerType = "user"
	OwnerTypeGroup OwnerType = "group"
)

// Status represents the general active/inactive status
type Status string

const (
	StatusActive   Status = "active"
	StatusInactive Status = "inactive"
)

// GroupMemberStatus represents the status of a user in a group
type GroupMemberStatus string

const (
	GroupMemberStatusActive  GroupMemberStatus = "active"
	GroupMemberStatusLeft    GroupMemberStatus = "left"
	GroupMemberStatusBlocked GroupMemberStatus = "blocked"
)

// InvitationStatus represents the status of a group invitation
type InvitationStatus string

const (
	InvitationStatusPending   InvitationStatus = "pending"
	InvitationStatusAccepted  InvitationStatus = "accepted"
	InvitationStatusRejected  InvitationStatus = "rejected"
	InvitationStatusExpired   InvitationStatus = "expired"
	InvitationStatusCancelled InvitationStatus = "cancelled"
)

// GroupRole represents a user's role within a group
type GroupRole string

const (
	GroupRoleOwner  GroupRole = "owner"
	GroupRoleAdmin  GroupRole = "admin"
	GroupRoleMember GroupRole = "member"
)

// TransactionType represents the type of a transaction
type TransactionType string

const (
	TransactionTypeIncome   TransactionType = "income"
	TransactionTypeExpense  TransactionType = "expense"
	TransactionTypeTransfer TransactionType = "transfer"
)

// ScopeType represents the scope of a budget
type ScopeType string

const (
	ScopeTypeAll        ScopeType = "all"
	ScopeTypeCategories ScopeType = "categories"
)

// PeriodType represents the recurrence period of a budget
type PeriodType string

const (
	PeriodTypeWeekly    PeriodType = "weekly"
	PeriodTypeMonthly   PeriodType = "monthly"
	PeriodTypeQuarterly PeriodType = "quarterly"
	PeriodTypeYearly    PeriodType = "yearly"
	PeriodTypeCustom    PeriodType = "custom"
)

