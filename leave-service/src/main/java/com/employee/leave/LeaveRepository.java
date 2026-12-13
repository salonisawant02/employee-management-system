
package com.employee.leave;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LeaveRepository extends JpaRepository<Leave, Long> {

    List<Leave> findByEmployeeId(Long employeeId);

    List<Leave> findByStatus(String status);

    List<Leave> findByEmployeeIdAndStatus(Long employeeId, String status);
}
