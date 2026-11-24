package mail

import (
	"strings"
	"testing"
)

func TestJobStartingTemplate(t *testing.T) {
	var body strings.Builder
	err := templates.ExecuteTemplate(&body, "job_starting_soon.html", map[string]any{
		"UserName": "User", "JobName": "Meeting", "StartTime": "2026-11-24 09:00 (UTC+07:00)", "MinutesLeft": 15,
	})
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"starting soon", "Start time", "09:00 (UTC&#43;07:00)", "starts in 15 min"} {
		if !strings.Contains(body.String(), want) {
			t.Fatalf("missing %q in %s", want, body.String())
		}
	}
}
