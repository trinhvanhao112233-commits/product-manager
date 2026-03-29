package com.example.productmanagerapi.service;

import com.example.productmanagerapi.entity.Task;
import com.example.productmanagerapi.dto.TaskRequest;
import com.example.productmanagerapi.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;

    public List<Task> getAllTasks() {
        return taskRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    public Task createTask(TaskRequest request) {
        Task task = Task.builder()
                .name(request.getName())
                .desc(request.getDesc())
                .shift(request.getShift())
                .assignmentDate(request.getAssignmentDate() != null ? request.getAssignmentDate() : java.time.LocalDate.now().toString())
                .build();
        return taskRepository.save(task);
    }

    public Task acceptTask(Long id, Long userId) {
        Task task = taskRepository.findById(id).orElseThrow();
        task.setStatus("processing");
        task.setAssigneeId(userId);
        task.setAssignedAt(LocalDateTime.now());
        return taskRepository.save(task);
    }

    public Task updateStatus(Long id, String status) {
        Task task = taskRepository.findById(id).orElseThrow();
        task.setStatus(status);
        return taskRepository.save(task);
    }

    public void deleteTask(Long id) {
        taskRepository.deleteById(id);
    }
}
