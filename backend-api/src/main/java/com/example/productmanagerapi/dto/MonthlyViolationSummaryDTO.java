package com.example.productmanagerapi.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MonthlyViolationSummaryDTO {
    private String month; // Format: "MM/yyyy"
    private double totalFine;
}
