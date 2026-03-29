package com.example.productmanagerapi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class ViolationSummaryDTO {
    private Long employeeId;
    private String employeeName;
    private long totalViolations;
    private double totalFineAmount;
    private String latestViolationContent;
    private LocalDateTime latestDate;
}
