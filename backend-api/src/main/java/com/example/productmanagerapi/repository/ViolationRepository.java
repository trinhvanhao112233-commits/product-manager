package com.example.productmanagerapi.repository;

import com.example.productmanagerapi.entity.Violation;
import com.example.productmanagerapi.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ViolationRepository extends JpaRepository<Violation, Long> {
    List<Violation> findByEmployeeOrderByCreatedAtDesc(User employee);
    List<Violation> findAllByOrderByCreatedAtDesc();
}
