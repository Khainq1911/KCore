FROM golang:1.26.1-alpine AS builder

WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server ./cmd
RUN CGO_ENABLED=0 GOOS=linux go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@v4.18.3

FROM alpine:3.22 AS runtime

RUN apk add --no-cache ca-certificates tzdata

WORKDIR /app
COPY --from=builder /out/server ./server
COPY --from=builder /go/bin/migrate ./migrate
COPY --from=builder /src/config ./config
COPY --from=builder /src/migrations ./migrations

EXPOSE 8080

ENTRYPOINT ["/app/server"]
