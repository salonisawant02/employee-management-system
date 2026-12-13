
package com.employee.auth;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class EmployeeServiceClient {

    private final RestClient restClient;

    public EmployeeServiceClient(
            @Value("${employee.service.url:http://localhost:8080}") String employeeServiceUrl) {

        this.restClient = RestClient.create(employeeServiceUrl);
    }

    public Integer createEmployee(CreateEmployeeRequest request) {

        Map<String, Object> employee = new HashMap<>();

        employee.put("firstName", request.getFirstName());
        employee.put("lastName", request.getLastName());
        employee.put("email", request.getEmail());
        employee.put("phone", request.getPhone());
        employee.put("department", request.getDepartment());
        employee.put("salary", request.getSalary());

        Map<?, ?> response = restClient.post()
                .uri("/api/employees")
                .contentType(MediaType.APPLICATION_JSON)
                .body(employee)
                .retrieve()
                .body(Map.class);

        if (response == null || response.get("id") == null) {
            throw new IllegalStateException(
                    "Employee Service did not return an employee ID");
        }

        return ((Number) response.get("id")).intValue();
    }
}
