package com.example.productmanagerapi.controller;

import com.example.productmanagerapi.dto.MonthlyViolationSummaryDTO;
import com.example.productmanagerapi.dto.ViolationSummaryDTO;
import com.example.productmanagerapi.entity.Violation;
import com.example.productmanagerapi.entity.User;
import com.example.productmanagerapi.repository.ViolationRepository;
import com.example.productmanagerapi.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/violations")
@RequiredArgsConstructor
public class ViolationController {

    private final ViolationRepository violationRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<?> getViolations(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        if ("admin".equals(user.getRole())) {
            return ResponseEntity.ok(violationRepository.findAllByOrderByCreatedAtDesc());
        } else {
            return ResponseEntity.ok(violationRepository.findByEmployeeOrderByCreatedAtDesc(user));
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> addViolation(@RequestBody Map<String, Object> request) {
        Long employeeId = Long.valueOf(request.get("employeeId").toString());
        String content = request.get("content").toString();
        Double fineAmount = request.containsKey("fineAmount") ? Double.valueOf(request.get("fineAmount").toString()) : 0.0;

        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        Violation violation = new Violation();
        violation.setEmployee(employee);
        violation.setContent(content);
        violation.setFineAmount(fineAmount);

        return ResponseEntity.ok(violationRepository.save(violation));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getViolationSummary(@RequestParam(required = false) String month) {
        List<User> employees = userRepository.findAll().stream()
                .filter(u -> !"admin".equals(u.getRole()))
                .collect(Collectors.toList());

        List<ViolationSummaryDTO> summary = employees.stream().map(emp -> {
            List<Violation> empViolations = violationRepository.findByEmployeeOrderByCreatedAtDesc(emp);
            
            if (month != null && !month.trim().isEmpty()) {
                empViolations = empViolations.stream()
                        .filter(v -> v.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM")).equals(month))
                        .collect(Collectors.toList());
            }

            long count = empViolations.size();
            double totalFine = empViolations.stream().mapToDouble(v -> v.getFineAmount() != null ? v.getFineAmount() : 0.0).sum();
            String latestContent = count > 0 ? empViolations.get(0).getContent() : "Chưa có lỗi";
            java.time.LocalDateTime latestDate = count > 0 ? empViolations.get(0).getCreatedAt() : null;
            
            return new ViolationSummaryDTO(emp.getId(), emp.getName(), count, totalFine, latestContent, latestDate);
        }).collect(Collectors.toList());

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getViolationsByUserId(@PathVariable Long userId, @RequestParam(required = false) String month) {
        User employee = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        List<Violation> violations = violationRepository.findByEmployeeOrderByCreatedAtDesc(employee);
        
        if (month != null && !month.trim().isEmpty()) {
            violations = violations.stream()
                    .filter(v -> v.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM")).equals(month))
                    .collect(Collectors.toList());
        }
        
        return ResponseEntity.ok(violations);
    }

    @GetMapping("/user/{userId}/monthly")
    public ResponseEntity<?> getMonthlySummary(@PathVariable Long userId, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        // Chỉ admin hoặc chính user đó mới được xem
        if (!"admin".equals(currentUser.getRole()) && !currentUser.getId().equals(userId)) {
            return ResponseEntity.status(403).body("Access denied");
        }

        User employee = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        
        List<Violation> violations = violationRepository.findByEmployeeOrderByCreatedAtDesc(employee);
        
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MM/yyyy");
        
        Map<String, Double> monthlyData = violations.stream()
            .collect(Collectors.groupingBy(
                v -> v.getCreatedAt().format(formatter),
                Collectors.summingDouble(v -> v.getFineAmount() != null ? v.getFineAmount() : 0.0)
            ));
            
        List<MonthlyViolationSummaryDTO> result = monthlyData.entrySet().stream()
            .map(entry -> new MonthlyViolationSummaryDTO(entry.getKey(), entry.getValue()))
            .sorted((a, b) -> b.getMonth().compareTo(a.getMonth())) // Sort mới nhất lên đầu
            .collect(Collectors.toList());

        return ResponseEntity.ok(result);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateViolation(@PathVariable Long id, @RequestBody Map<String, Object> request) {
        Violation violation = violationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Violation not found"));
        if (request.containsKey("content")) {
            violation.setContent(request.get("content").toString());
        }
        if (request.containsKey("fineAmount")) {
            violation.setFineAmount(Double.valueOf(request.get("fineAmount").toString()));
        }
        return ResponseEntity.ok(violationRepository.save(violation));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteViolation(@PathVariable Long id) {
        violationRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
