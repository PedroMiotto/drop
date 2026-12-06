package app.drop.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "transfer_reports")
public class TransferReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transfer_id", length = 16, nullable = false)
    private String transferId;

    @Column(name = "reporter_ip_hash", length = 64, nullable = false)
    private String reporterIpHash;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public TransferReport() {}

    public TransferReport(String transferId, String reporterIpHash, Instant createdAt) {
        this.transferId = transferId;
        this.reporterIpHash = reporterIpHash;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getTransferId() { return transferId; }
    public String getReporterIpHash() { return reporterIpHash; }
    public Instant getCreatedAt() { return createdAt; }
}