package app.drop.dto;

public record TransferFileDto(
        String id,
        String originalName,
        long sizeBytes,
        String mimeType
) {}
