package app.drop.repository;

import app.drop.domain.TransferReport;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransferReportRepository extends JpaRepository<TransferReport, Long> {

    boolean existsByTransferIdAndReporterIpHash(String transferId, String reporterIpHash);
}