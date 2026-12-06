package app.drop.repository;

import app.drop.domain.Transfer;
import app.drop.domain.TransferStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface TransferRepository extends JpaRepository<Transfer, String> {

    List<Transfer> findByStatusNotOrExpiresAtBefore(TransferStatus activeStatus, Instant now);
}