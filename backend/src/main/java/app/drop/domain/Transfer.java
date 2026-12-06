package app.drop.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "transfers")
public class Transfer {

    @Id
    @Column(length = 16, nullable = false)
    private String id;

    @Column(name = "delete_token_hash", length = 64, nullable = false)
    private String deleteTokenHash;

    @Enumerated(EnumType.STRING)
    @Column(length = 16, nullable = false)
    private TransferStatus status;

    @Column(name = "expiration_option", length = 8, nullable = false)
    private String expirationOption;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "total_size_bytes", nullable = false)
    private long totalSizeBytes;

    @Column(name = "report_count", nullable = false)
    private int reportCount;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @OneToMany(mappedBy = "transfer", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<TransferFile> files = new ArrayList<>();

    public void addFile(TransferFile file) {
        files.add(file);
        file.setTransfer(this);
    }

    public boolean isExpiredAt(Instant now) {
        return !expiresAt.isAfter(now);
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getDeleteTokenHash() { return deleteTokenHash; }
    public void setDeleteTokenHash(String deleteTokenHash) { this.deleteTokenHash = deleteTokenHash; }

    public TransferStatus getStatus() { return status; }
    public void setStatus(TransferStatus status) { this.status = status; }

    public String getExpirationOption() { return expirationOption; }
    public void setExpirationOption(String expirationOption) { this.expirationOption = expirationOption; }

    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }

    public long getTotalSizeBytes() { return totalSizeBytes; }
    public void setTotalSizeBytes(long totalSizeBytes) { this.totalSizeBytes = totalSizeBytes; }

    public int getReportCount() { return reportCount; }
    public void setReportCount(int reportCount) { this.reportCount = reportCount; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public List<TransferFile> getFiles() { return files; }
    public void setFiles(List<TransferFile> files) { this.files = files; }
}