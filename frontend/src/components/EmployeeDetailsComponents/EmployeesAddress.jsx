// src/components/EmployeeDetailsComponents/EmployeesAddress.jsx
import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from "react-toastify";

const EmployeesAddress = ({ view, employee_id, onNext, onBack }) => {
  const { user } = useAuth();
  const defaultAddress = {
    id: "",
    present_house: "",
    present_road_block_sector: "",
    present_city_village: "",
    present_police_station: "",
    present_district: "",
    present_postal_code: "",
    permanent_house: "",
    permanent_road_block_sector: "",
    permanent_city_village: "",
    permanent_police_station: "",
    permanent_district: "",
    permanent_postal_code: "",
  }

  const [addressDetails, setAddressDetails] = useState(defaultAddress);
  const [districtListPresent, setDistrictListPresent] = useState([]);
  const [districtListParmanent, setDistrictListParmanent] = useState([]);
  const [districtIdPresent, setDistrictIdPresent] = useState(null);
  const [districtIdParmanent, setDistrictIdParmanent] = useState(null);
  const [policeStationListPresent, setPoliceStationListPresent] = useState([]);
  const [policeStationListParmanent, setPoliceStationListParmanent] = useState([]);
  const [rolePermissions, setRolePermissions] = useState({});
  
  // NEW: State for "Other" police station option
  const [showOtherPoliceStation, setShowOtherPoliceStation] = useState(false);
  const [otherPoliceStationValue, setOtherPoliceStationValue] = useState("");

  useEffect(() => {
    const fetchRolePermissions = async () => {
      try {
        let res;
        if(view.isAddNewEmployeeProfileView || view.isEmployeeProfileView){
          res = await api.get(`system/role-permissions/${user.role}/${"Employee"}/${"EmployeeAddress"}/`);
        } else if(view.isOwnProfileView){
          res = await api.get(`system/role-permissions/${user.role}/${"MyProfile"}/${"MyAddress"}/`);
        } else {
          return;
        }
        setRolePermissions(res?.data || {}); 
      } catch (error) {
        console.warn("Error fetching role permissions", error);
        setRolePermissions({}); 
      }
    };

    fetchRolePermissions();
  }, []);

  useEffect(() => {
    const fetchAddressDetails = async () => {
      try {
        if (!rolePermissions.view) {
          return;
        }
        let res;
        if(employee_id && (view.isEmployeeProfileView || view.isAddNewEmployeeProfileView)){
          res = await api.get(`employees/employee-address/${employee_id}/`);
        } else if(view.isOwnProfileView){
          res = await api.get('employees/my-address/');
        } else {
          return;
        }
        setAddressDetails(res?.data || defaultAddress); 
      } catch (error) {
        console.warn("No address details found, showing empty form.");
        setAddressDetails(defaultAddress);
      }
    };

    fetchAddressDetails();
  }, [rolePermissions, employee_id]);

  useEffect(() => {
    const fetchDistrictList = async () => {
      try {
        const res = await api.get(`system/configurations/bd-district-list/`);
        setDistrictListPresent(Array.isArray(res.data) ? res.data : res.data ? [res.data] : []);
        setDistrictListParmanent(Array.isArray(res.data) ? res.data : res.data ? [res.data] : []);
      } catch (error) {
        console.warn("Error Fetching District List", error);
        setDistrictListPresent([]);
        setDistrictListParmanent([]);
      }
    };

    fetchDistrictList();
  }, []);

  useEffect(() => {
    const fetchPoliceStationListPresent = async () => {
      try {
        let res;
        if (districtIdPresent){
          res = await api.get(`system/configurations/bd-thana-list/${districtIdPresent}`);
        } else {
          res = await api.get(`system/configurations/bd-thana-list/`);
        }
        setPoliceStationListPresent(Array.isArray(res.data) ? res.data : res.data ? [res.data] : []);
      } catch (error) {
        console.warn("Error Fetching Thana List Present", error);
        setPoliceStationListPresent([]);
      }
    };

    fetchPoliceStationListPresent();
  }, [districtIdPresent]);

  useEffect(() => {
    const fetchPoliceStationListParmanent = async () => {
      try {
        let res;
        if (districtIdParmanent){
          res = await api.get(`system/configurations/bd-thana-list/${districtIdParmanent}`);
        } else {
          res = await api.get(`system/configurations/bd-thana-list/`);
        }
        setPoliceStationListParmanent(Array.isArray(res.data) ? res.data : res.data ? [res.data] : []);
      } catch (error) {
        console.warn("Error Fetching Thana List Parmanent", error);
        setPoliceStationListParmanent([]);
      }
    };

    fetchPoliceStationListParmanent();
  }, [districtIdParmanent]);

  // UPDATED: Handle change with police station "other" option
  const handleChange = (field, value) => {
    // Special handling for police station "other" option
    if (field === "permanent_police_station") {
      if (value === "other") {
        setShowOtherPoliceStation(true);
        setAddressDetails((prev) => ({ ...prev, [field]: "" }));
      } else {
        setShowOtherPoliceStation(false);
        setOtherPoliceStationValue("");
        setAddressDetails((prev) => ({ ...prev, [field]: value }));
      }
    } else {
      setAddressDetails((prev) => ({ ...prev, [field]: value }));
    }
  };


  const validateAddress = (address) => {
    // Present Address validations - ALL REQUIRED
    if (!address.present_house?.trim()) {
      toast.warning("Present House is required.");
      return false;
    }
    if (!address.present_road_block_sector?.trim()) {
      toast.warning("Present Road/Block/Sector is required.");
      return false;
    }
    if (!address.present_city_village?.trim()) {
      toast.warning("Present City/Village is required.");
      return false;
    }
    if (!address.present_district) {
      toast.warning("Present District is required.");
      return false;
    }
    if (!address.present_postal_code?.trim()) {
      toast.warning("Present Postal Code is required.");
      return false;
    }

    // Permanent Address validations
    if (!address.permanent_city_village?.trim()) {
      toast.warning("Permanent City/Village is required.");
      return false;
    }
    if (!address.permanent_district) {
      toast.warning("Permanent District is required.");
      return false;
    }
    
    // UPDATED: Police station validation for "other" option
    if (showOtherPoliceStation) {
      if (!otherPoliceStationValue?.trim()) {
        toast.warning("Please enter police station name.");
        return false;
      }
    } else {
      if (!address.permanent_police_station) {
        toast.warning("Permanent Police Station is required.");
        return false;
      }
    }
    
    if (!address.permanent_postal_code?.trim()) {
      toast.warning("Permanent Postal Code is required.");
      return false;
    }
    
    return true;
  };


  // UPDATED: Handle save with other police station value
  const handleSave = async () => {
    if (!validateAddress(addressDetails)) return;
    
    // Prepare data with other police station value if selected
    const saveData = {
      ...addressDetails,
      permanent_police_station: showOtherPoliceStation ? null : addressDetails.permanent_police_station,
      permanent_police_station_custom: showOtherPoliceStation ? otherPoliceStationValue : "",
    };
    
    console.log("Address to save:", saveData);
    
    try {
      if(employee_id && (view.isEmployeeProfileView || view.isAddNewEmployeeProfileView)){
        if(!saveData.id){
          if (!rolePermissions.create) {
            toast.warning("You don't have permission to create.");
            return;
          }
          const res = await api.post(`employees/employee-address/${employee_id}/`, saveData);
          if(res.status === 201){
            toast.success("Address created successfully!");
            setAddressDetails(res?.data || saveData);
          }
        } else {
          if (!rolePermissions.edit) {
            toast.warning("You don't have permission to edit.");
            return;
          }
          const res = await api.put(`employees/employee-address/${employee_id}/`, saveData);
          if(res.status === 200){
            toast.success("Address updated successfully!");
            setAddressDetails(res?.data || saveData);
          }
        }
      } else if(view.isOwnProfileView){
        if(!saveData.id){
          if (!rolePermissions.create) {
            toast.warning("You don't have permission to create.");
            return;
          }
          const res = await api.post(`employees/my-address/`, saveData);
          if(res.status === 201){
            toast.success("Address created successfully!");
            setAddressDetails(res?.data || saveData);
          }
        } else {
          if (!rolePermissions.edit) {
            toast.warning("You don't have permission to edit.");
            return;
          }
          const res = await api.put(`employees/my-address/`, saveData);
          if(res.status === 200){
            toast.success("Address updated successfully!");
            setAddressDetails(res?.data || saveData);
          }
        }
      } else {
        alert("You don't have permission to perform this action.");
        return;
      }
    } catch (error) {
      console.error("Error saving employee address details:", error);
      alert("Failed to save address details.");
    }
  };

  return (
    <div className="address-container">
      <div className="address-content">
        {/* Present Address Section */}
        <div className="address-section">
          <div className="section-header">Present Address</div>
          
          <div className="address-grid">
            {/* House, Apartment */}
            <div className="input-group">
              <label>House, Apartment*</label>
              <input
                type="text"
                placeholder="Enter details"
                value={addressDetails.present_house || ""}
                onChange={(e) => handleChange("present_house", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>

            {/* Road/Block/Sector - REQUIRED */}
            <div className="input-group">
              <label>Road/Block/Sector*</label>
              <input
                type="text"
                placeholder="Enter details"
                value={addressDetails.present_road_block_sector || ""}
                onChange={(e) => handleChange("present_road_block_sector", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>

            {/* City/Village */}
            <div className="input-group">
              <label>Area*</label>
              <input
                type="text"
                placeholder="Enter area"
                value={addressDetails.present_city_village || ""}
                onChange={(e) => handleChange("present_city_village", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>

            {/* Police Station - KEEP COMMENTED OUT as per requirement */}
            {/* <div className="input-group">
              <label>Police Station*</label>
              <select
                value={addressDetails.present_police_station || ""}
                onChange={(e) => handleChange("present_police_station", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              >
                <option value="">-- Select --</option>
                {policeStationListPresent.map((policeStation) => (
                  <option key={policeStation.id} value={policeStation.id}>{policeStation.name}</option>
                ))}
              </select>
            </div> */}

            {/* District */}
            <div className="input-group">
              <label>District*</label>
              <select
                value={addressDetails.present_district || ""}
                onChange={(e) => {
                  setDistrictIdPresent(parseInt(e.target.value))
                  handleChange("present_district", e.target.value)
                }}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              >
                <option value="">-- Select --</option>
                {districtListPresent.map((district) => (
                  <option key={district.id} value={district.id}>{district.name}</option>
                ))}
              </select>
            </div>

            {/* Postal Code */}
            <div className="input-group">
              <label>Postal Code*</label>
              <input
                type="number"
                placeholder="Enter postal code"
                value={addressDetails.present_postal_code || ""}
                onChange={(e) => handleChange("present_postal_code", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>
          </div>
        </div>

        {/* Permanent Address Section */}
        <div className="address-section">
          <div className="section-header">Permanent Address</div>
          
          <div className="address-grid">
            {/* House, Apartment - NOT REQUIRED */}
            <div className="input-group">
              <label>House, Apartment</label>
              <input
                type="text"
                placeholder="Optional"
                value={addressDetails.permanent_house || ""}
                onChange={(e) => handleChange("permanent_house", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>

            {/* Road/Block/Sector - NOT REQUIRED */}
            <div className="input-group">
              <label>Road/Block/Sector</label>
              <input
                type="text"
                placeholder="Optional"
                value={addressDetails.permanent_road_block_sector || ""}
                onChange={(e) => handleChange("permanent_road_block_sector", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>

            {/* City/Village - REQUIRED */}
            <div className="input-group">
              <label>City/Village/Area*</label>
              <input
                type="text"
                placeholder="Enter details"
                value={addressDetails.permanent_city_village || ""}
                onChange={(e) => handleChange("permanent_city_village", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>

            {/* District - REQUIRED */}
            <div className="input-group">
              <label>District*</label>
              <select
                value={addressDetails.permanent_district || ""}
                onChange={(e) => {
                  setDistrictIdParmanent(parseInt(e.target.value))
                  handleChange("permanent_district", e.target.value)
                }}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              >
                <option value="">-- Select --</option>
                {districtListParmanent.map((district) => (
                  <option key={district.id} value={district.id}>{district.name}</option>
                ))}
              </select>
            </div>

            {/* Police Station - REQUIRED with "Other" option */}
            <div className="input-group">
              <label>Police Station*</label>
              {!showOtherPoliceStation ? (
                <select
                  value={addressDetails.permanent_police_station || ""}
                  onChange={(e) => handleChange("permanent_police_station", e.target.value)}
                  disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
                >
                  <option value="">-- Select --</option>
                  {policeStationListParmanent.map((policeStation) => (
                    <option key={policeStation.id} value={policeStation.id}>
                      {policeStation.name}
                    </option>
                  ))}
                  {/* NEW: "Other" option */}
                  <option value="other">Other (Please specify)</option>
                </select>
              ) : (
                <div className="other-input-container">
                  <input
                    type="text"
                    placeholder="Enter police station name"
                    value={otherPoliceStationValue}
                    onChange={(e) => setOtherPoliceStationValue(e.target.value)}
                    disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
                  />
                  <button 
                    type="button"
                    className="back-to-select-btn"
                    onClick={() => {
                      setShowOtherPoliceStation(false);
                      setOtherPoliceStationValue("");
                      handleChange("permanent_police_station", "");
                    }}
                  >
                    Back to List
                  </button>
                </div>
              )}
            </div>

            {/* Postal Code - REQUIRED */}
            <div className="input-group">
              <label>Postal Code*</label>
              <input
                type="number"
                placeholder="Enter postal code"
                value={addressDetails.permanent_postal_code || ""}
                onChange={(e) => handleChange("permanent_postal_code", e.target.value)}
                disabled={addressDetails.id ? !rolePermissions.edit : !rolePermissions.create}
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        {(addressDetails.id ? rolePermissions.edit : rolePermissions.create) && (
          <div className="save-container">
            <button className="save-btn" onClick={handleSave}>
              Save
            </button>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="navigation-buttons">
        <div className="left-buttons">
        </div>
        <div className="right-buttons">
          <button className="back-btn" onClick={onBack}>Back</button>
          <button className="next-btn" onClick={onNext}>Next</button>
        </div>
      </div>
    </div>
  );
};

export default EmployeesAddress;