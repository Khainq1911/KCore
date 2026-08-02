package logger

import (
	"log/slog"
	"os"
)

// Init initializes the global slog logger.
// You can pass the environment string (e.g., "production" or "development").
func Init(env string) {
	var handler slog.Handler

	opts := &slog.HandlerOptions{
		// Show source file and line number in logs
		AddSource: true,
	}

	if env == "production" {
		opts.Level = slog.LevelInfo
		handler = slog.NewJSONHandler(os.Stdout, opts)
	} else {
		opts.Level = slog.LevelDebug
		handler = slog.NewTextHandler(os.Stdout, opts)
	}

	// Create logger and set it as the default for the standard log package
	logger := slog.New(handler)
	slog.SetDefault(logger)
}
