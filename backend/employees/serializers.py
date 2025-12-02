from rest_framework import serializers
from .models import WorkExperience, Education, TrainingCertificate, PersonalDetail, Address, Attatchment
from django.core.mail import send_mail
from django.utils.crypto import get_random_string
from django.conf import settings
from system.models import Employee
from system.utils.serializers import SmartUpdateSerializer
import re
from django.core.validators import validate_email
from django.core.exceptions import ValidationError


class AddressSerializer(SmartUpdateSerializer):
    class Meta:
        model = Address
        fields = "__all__"
        read_only_fields = ("employee",)


class WorkExperienceSerializer(SmartUpdateSerializer):
    class Meta:
        model = WorkExperience
        fields = "__all__"
        read_only_fields = ("employee","id",)

class EducationSerializer(SmartUpdateSerializer):
    class Meta:
        model = Education
        fields = "__all__"
        read_only_fields = ("employee","id",)

    
class TrainingCertificateSerializer(SmartUpdateSerializer):
    class Meta:
        model = TrainingCertificate
        fields = "__all__"
        read_only_fields = ("employee","id",)


class AttatchmentSerializer(SmartUpdateSerializer):
    class Meta:
        model = Attatchment
        fields = "__all__"
        read_only_fields = ("employee","id",)

class AttatchmentUpdateSerializer(SmartUpdateSerializer):
    class Meta:
        model = Attatchment
        fields = "__all__"
        read_only_fields = ("employee","id",)
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Make all file fields optional for updates
        for field_name in ['photo', 'signature', 'national_id', 'passport', 'employee_agreement']:
            if field_name in self.fields:
                self.fields[field_name].required = False

class EmployeeListSerializer(serializers.ModelSerializer):
    department = serializers.CharField(source="department.name", read_only=True)
    designation = serializers.CharField(source="designation.name", read_only=True)
    
    class Meta:
        model = Employee
        fields = ["id", "email", "name", "department", "designation", "is_active"]
        read_only_fields = fields


class EmployeeOfficialDetailSerializer(SmartUpdateSerializer):

    class Meta:
        model = Employee
        fields = [
            "id", "name", "email",
            "joining_date", "basic_salary",
            "department", "designation", "grade",
            "reporting_manager", "role", "is_active",
            "reviewed_by_rm", "reviewed_by_hr", "reviewed_by_hod", "reviewed_by_coo", "reviewed_by_ceo",
        ]

    def validate_email(self, value):
        # 1. Basic Django email validation
        try:
            validate_email(value)
        except ValidationError:
            raise serializers.ValidationError("Please enter a valid email address.")
        
        # 2. Email format regex validation
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, value):
            raise serializers.ValidationError("Invalid email format.")
        
        # 3. Length validation
        if len(value) > 254:
            raise serializers.ValidationError("Email address is too long.")
        
        # 4. Disposable email detection
        disposable_domains = [
            "tempmail.com", "guerrillamail.com", "mailinator.com", 
            "10minutemail.com", "throwawaymail.com", "fakeinbox.com",
            "yopmail.com", "trashmail.com", "disposablemail.com"
        ]
        
        domain = value.split('@')[-1].lower()
        if domain in disposable_domains:
            raise serializers.ValidationError("Disposable/temporary email addresses are not allowed.")
        
        # 5. ALLOW BOTH company AND personal domains
        allowed_domains = [
            "sonaliintellect.com",  # Company domain
            "gmail.com", "yahoo.com", "outlook.com", "hotmail.com",
            "live.com", "icloud.com", "protonmail.com", "aol.com"
            # Add more domains as needed
        ]
        
        if domain not in allowed_domains:
            raise serializers.ValidationError(
                "Email must be from Sonali Intellect (@sonaliintellect.com) or supported personal email providers."
            )
        
        return value
    
    def create(self, validated_data):
        email = validated_data.get("email")
        raw_password = validated_data.pop("raw_password", None) or get_random_string(8)
        
        try:
            employee = Employee.objects.create_user(
                password=raw_password,
                **validated_data
            )

            # Email credentials
            email_subject = "Welcome to Sonali Intellect Limited! Your Account Credentials"

            email_message = (
                f"Hello {employee.name},\n\n"
                f"Welcome to Sonali Intellect Limited!\n\n"
                f"As part of Sonali Intellect Limited's initiative to automate employee profiles, your employee account has been created.\n\n"
                f"Your login details:\n\n"
                f"• Email: {email}\n"
                f"• Temporary Password: {raw_password}\n\n"
                f"Please log in at {settings.LOGIN_URL} and update your password immediately.\n\n"
                f"This is an automated message. For any assistance, please contact your HR representative.\n\n"
                f"Thank you,\n"
                f"Sonali Intellect Limited,\n" 
                f"HR Team"
            )

            send_mail(
                subject=email_subject,
                message=email_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=True,
            )

            return employee
            
        except Exception as e:
            raise serializers.ValidationError(f"Error creating employee: {str(e)}")
          


class EmployeePersonalDetailSerializer(SmartUpdateSerializer):
    employee_name = serializers.CharField(source='employee.name', read_only=True)

    class Meta:
        model = PersonalDetail
        fields = [
            "employee_name",
            "id", "father_name", "mother_name", "phone_number", "personal_email",
            "date_of_birth", "national_id", "passport_number","blood_group", 
            "marital_status", "spouse_name", "spouse_nid",
            "emergency_contact_name", "emergency_contact_relationship", "emergency_contact_number",
        ]
    
    def to_representation(self, instance):
        data = super().to_representation(instance)

        employee = getattr(instance, "employee", None) or getattr(self.context.get("view").request, "_employee_instance", None)
        if employee:
            data["employee_name"] = employee.name

        return data