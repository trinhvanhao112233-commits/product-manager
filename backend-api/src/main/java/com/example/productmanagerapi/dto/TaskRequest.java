package com.example.productmanagerapi.dto;

import lombok.Data;

@Data
public class TaskRequest {
    private String name;
    private String desc;
    private Integer shift;
    private String assignmentDate;
}
