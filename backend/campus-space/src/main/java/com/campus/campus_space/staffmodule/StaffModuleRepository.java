package com.campus.campus_space.staffmodule;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StaffModuleRepository extends JpaRepository<StaffModule, Long> {

    List<StaffModule> findByStaffIdOrderByCodeAsc(Long staffId);

    List<StaffModule> findByStaffIdAndStatusOrderByCodeAsc(Long staffId, String status);

    Optional<StaffModule> findByIdAndStaffId(Long id, Long staffId);

    boolean existsByStaffIdAndCode(Long staffId, String code);
}