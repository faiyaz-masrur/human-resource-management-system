from celery import shared_task
from datetime import date
from calendar import monthrange

from appraisals.models import EmployeeAppraisalTimer, EmployeeAppraisalStatus, AppraisalDetails
from employees.models import WorkExperience
from system.models import Employee, RolePermission, ReportingManager, Hr, Hod, Coo, Ceo


@shared_task
def process_employee_signal(employee_id, created, update_fields=None):
    try:
        employee = Employee.objects.get(id=employee_id)
    except Employee.DoesNotExist:
        return

    joining_date = employee.joining_date
    role = employee.role
    current_date = date.today()

    # ----------- CREATE -----------
    if created:
        WorkExperience.objects.create(
            employee=employee,
            organization="Sonali Intellect Limited",
            designation=employee.designation.name if employee.designation else "",
            department=employee.department.name if employee.department else "",
            start_date=employee.joining_date or current_date,
            end_date=None,
        )

        if role:
            employee_review_permission_list = RolePermission.objects.filter(
                role=role, workspace='ReviewAppraisal'
            )

            for perm in employee_review_permission_list:
                if perm.sub_workspace == 'EmployeeRmReview' and (perm.create or perm.edit):
                    ReportingManager.objects.get_or_create(manager=employee)

                elif perm.sub_workspace == 'EmployeeHrReview' and (perm.create or perm.edit):
                    Hr.objects.get_or_create(hr=employee)

                elif perm.sub_workspace == 'EmployeeHodReview' and (perm.create or perm.edit):
                    Hod.objects.get_or_create(hod=employee)

                elif perm.sub_workspace == 'EmployeeCooReview' and (perm.create or perm.edit):
                    Coo.objects.get_or_create(coo=employee)

                elif perm.sub_workspace == 'EmployeeCeoReview' and (perm.create or perm.edit):
                    Ceo.objects.get_or_create(ceo=employee)

        timer = None
        if joining_date:
            timer, _ = EmployeeAppraisalTimer.objects.get_or_create(
                employee=employee,
                defaults={
                    "employee_self_appraisal_start":
                        date(current_date.year, 3, 1) if joining_date < date(2023, 4, 1)
                        else date(current_date.year + 1, joining_date.month, 1) if joining_date.year == current_date.year
                        else date(current_date.year, joining_date.month, 1),

                    "employee_self_appraisal_remind":
                        date(current_date.year, 3, 15) if joining_date < date(2023, 4, 1)
                        else date(current_date.year+1, joining_date.month, 15) if joining_date.year == current_date.year
                        else date(current_date.year, joining_date.month, 15),

                    "employee_self_appraisal_end":
                        date(current_date.year, 3, monthrange(current_date.year, 3)[1]) if joining_date < date(2023, 4, 1)
                        else date(current_date.year+1, joining_date.month, monthrange(current_date.year+1, joining_date.month)[1]) if joining_date.year == current_date.year
                        else date(current_date.year, joining_date.month, monthrange(current_date.year, joining_date.month)[1]),
                }
            )

        status = EmployeeAppraisalStatus.objects.create(employee=employee)

        review_mappings = [
            ('reviewed_by_rm', 'rm_review_done'),
            ('reviewed_by_hr', 'hr_review_done'),
            ('reviewed_by_hod', 'hod_review_done'),
            ('reviewed_by_coo', 'coo_review_done'),
            ('reviewed_by_ceo', 'ceo_review_done'),
        ]

        for emp_attr, stat_attr in review_mappings:
            if getattr(employee, emp_attr, False):
                setattr(status, stat_attr, 'PENDING')

        status.appraisal_date = timer.employee_self_appraisal_start if timer else None
        status.save()

        AppraisalDetails.objects.create(
            employee=employee,
            reporting_manager=employee.reporting_manager,
            appraisal_status=status,
            appraisal_start_date=timer.employee_self_appraisal_start if timer else None,
            appraisal_end_date=timer.employee_self_appraisal_end if timer else None,
            factor=0.55,
        )

    # ----------- UPDATE -----------
    else:
        update_fields = update_fields or []

        # joining_date updated
        if 'joining_date' in update_fields:
            timer, _ = EmployeeAppraisalTimer.objects.update_or_create(
                employee=employee,
                defaults={
                    "employee_self_appraisal_start":
                        date(current_date.year, 3, 1) if joining_date < date(2023, 4, 1)
                        else date(current_date.year+1, joining_date.month, 1) if joining_date.year == current_date.year
                        else date(current_date.year, joining_date.month, 1),

                    "employee_self_appraisal_remind":
                        date(current_date.year, 3, 15) if joining_date < date(2023, 4, 1)
                        else date(current_date.year+1, joining_date.month, 15) if joining_date.year == current_date.year
                        else date(current_date.year, joining_date.month, 15),

                    "employee_self_appraisal_end":
                        date(current_date.year, 3, monthrange(current_date.year, 3)[1]) if joining_date < date(2023, 4, 1)
                        else date(current_date.year+1, joining_date.month, monthrange(current_date.year+1, joining_date.month)[1]) if joining_date.year == current_date.year
                        else date(current_date.year, joining_date.month, monthrange(current_date.year, joining_date.month)[1]),
                }
            )

            AppraisalDetails.objects.update_or_create(
                employee=employee,
                defaults={
                    "appraisal_start_date": timer.employee_self_appraisal_start,
                    "appraisal_end_date": timer.employee_self_appraisal_end,
                }
            )

            EmployeeAppraisalStatus.objects.update_or_create(
                employee=employee,
                defaults={
                    "appraisal_date": timer.employee_self_appraisal_start,
                }
            )

        if 'joining_date' in update_fields or 'designation' in update_fields or 'department' in update_fields:
            WorkExperience.objects.update_or_create(
                employee=employee,
                organization="Sonali Intellect Limited",
                end_date=None,
                defaults={
                    "designation": employee.designation.name if employee.designation else "",
                    "department": employee.department.name if employee.department else "",
                    "start_date": employee.joining_date or current_date,
                }
            )
            
        # role updated
        if 'role' in update_fields:
            permissions = RolePermission.objects.filter(role=role, workspace='ReviewAppraisal')

            for perm in permissions:
                has_permission = perm.create or perm.edit

                if perm.sub_workspace == 'EmployeeRmReview':
                    exists = ReportingManager.objects.filter(manager=employee).exists()
                    if has_permission and not exists:
                        ReportingManager.objects.create(manager=employee)
                    elif not has_permission and exists:
                        ReportingManager.objects.filter(manager=employee).delete()

                elif perm.sub_workspace == 'EmployeeHrReview':
                    exists = Hr.objects.filter(hr=employee).exists()
                    if has_permission and not exists:
                        Hr.objects.create(hr=employee)
                    elif not has_permission and exists:
                        Hr.objects.filter(hr=employee).delete()

                elif perm.sub_workspace == 'EmployeeHodReview':
                    exists = Hod.objects.filter(hod=employee).exists()
                    if has_permission and not exists:
                        Hod.objects.create(hod=employee)
                    elif not has_permission and exists:
                        Hod.objects.filter(hod=employee).delete()

                elif perm.sub_workspace == 'EmployeeCooReview':
                    exists = Coo.objects.filter(coo=employee).exists()
                    if has_permission and not exists:
                        Coo.objects.create(coo=employee)
                    elif not has_permission and exists:
                        Coo.objects.filter(coo=employee).delete()

                elif perm.sub_workspace == 'EmployeeCeoReview':
                    exists = Ceo.objects.filter(ceo=employee).exists()
                    if has_permission and not exists:
                        Ceo.objects.create(ceo=employee)
                    elif not has_permission and exists:
                        Ceo.objects.filter(ceo=employee).delete()
