# Tariff Change in Request Service Page

## What Was Updated

✅ **Added Tariff Change Fields to Request Service Page**
- Location: `frontend/vite-project/src/RolePages/Customer/Request_Service.jsx`
- When user selects "Tariff Change" from the service options, specific tariff-related fields now appear

## Changes Made

### 1. **Added Form State Fields**
```javascript
// Tariff-change specific fields
currentTariff: '',
requestedTariff: '',
monthlyConsumption: '',
tariffChangeReason: '',
businessType: '',
additionalNotes: ''
```

### 2. **Added Validation Logic**
- BP/PB Number is required
- Current tariff must be selected
- Requested tariff must be selected and different from current
- Monthly consumption is required
- Reason for change is required

### 3. **Added Form Fields UI**
When "Tariff Change" is selected, the following fields appear:

#### Required Fields:
- ✅ **BP/PB Number** - Text input
- ✅ **Current Tariff Plan** - Dropdown with 6 options:
  - Residential - Low Usage (0-50 kWh/month) - 0.85 ETB/kWh
  - Residential - Medium Usage (51-200 kWh/month) - 1.20 ETB/kWh
  - Residential - High Usage (200+ kWh/month) - 1.85 ETB/kWh
  - Commercial - Small Business (0-500 kWh/month) - 2.10 ETB/kWh
  - Commercial - Medium Business (501-2000 kWh/month) - 2.45 ETB/kWh
  - Industrial (2000+ kWh/month) - 2.80 ETB/kWh
- ✅ **Requested Tariff Plan** - Dropdown with same 6 options
- ✅ **Average Monthly Consumption (kWh)** - Number input
- ✅ **Reason for Change** - Dropdown with options:
  - Increased household size
  - New appliances/equipment
  - Business expansion
  - Change in business type
  - Reduced consumption
  - Cost optimization
  - Other

#### Optional Fields:
- **Business Type** - Text input (appears only when commercial/industrial tariff is selected)
- **Additional Notes** - Textarea for extra information

### 4. **Added Request Payload**
When submitting a tariff change request, the following data is sent:
```javascript
requestData.tariffChange = {
    currentTariff: formData.currentTariff,
    requestedTariff: formData.requestedTariff,
    monthlyConsumption: formData.monthlyConsumption,
    reason: formData.tariffChangeReason,
    businessType: formData.businessType || null,
    additionalNotes: formData.additionalNotes || null
};
requestData.bpNumber = formData.bpNumber;
```

## UI Features

### Design Elements:
- 🎨 **Gradient Background** - Blue to indigo gradient for the form section
- 💰 **Dollar Sign Icon** - Visual indicator for tariff change
- 🔵 **Color-Coded Inputs** - Blue focus for current tariff, green for requested
- ⚠️ **Info Box** - Processing time and requirements displayed
- ✅ **Real-time Validation** - Error messages appear immediately
- 📱 **Responsive Design** - Works on all screen sizes

### User Experience:
- Clear section header with icon
- Organized form layout
- Helpful placeholder text
- Conditional business type field
- Processing time information
- Smooth transitions and focus states

## How to Use

### For Customers:

1. **Navigate to Request Service**
   - Click "Request Service" in the sidebar
   - Or go to `/request-service`

2. **Select Tariff Change**
   - Click on the "Tariff Change" card
   - Form will display tariff-specific fields

3. **Fill in the Form**
   - Enter BP/PB number
   - Select current tariff plan
   - Select desired tariff plan (must be different)
   - Enter average monthly consumption
   - Select reason for change
   - Add business type if commercial/industrial
   - Add any additional notes

4. **Submit Request**
   - Click "Submit Request"
   - Ticket will be created
   - Redirected to Track Ticket page

## Backend Integration

The tariff change data is sent to:
```
POST /api/service-requests
```

With payload structure:
```json
{
  "ticketId": "SRV-2024-XXXXX",
  "serviceType": "tariff-change",
  "bpNumber": "BP123456",
  "phone": "0911234567",
  "fullName": "Customer Name",
  "fullAddress": "...",
  "documents": [],
  "tariffChange": {
    "currentTariff": "residential-low",
    "requestedTariff": "residential-medium",
    "monthlyConsumption": "150",
    "reason": "Increased household size",
    "businessType": null,
    "additionalNotes": "Added new appliances"
  }
}
```

## Validation Rules

1. **BP/PB Number**: Required, must not be empty
2. **Current Tariff**: Required, must select one option
3. **Requested Tariff**: Required, must be different from current tariff
4. **Monthly Consumption**: Required, must be a number
5. **Reason**: Required, must select from dropdown
6. **Business Type**: Optional, but recommended for commercial/industrial

## Error Handling

- ❌ Missing required fields show red error messages
- ❌ Same current and requested tariff shows validation error
- ❌ Form won't submit until all validations pass
- ✅ Success message and redirect after submission

## Testing

### Test Scenarios:

1. **Happy Path**
   - Select tariff change
   - Fill all required fields
   - Submit successfully
   - Verify ticket created

2. **Validation Errors**
   - Try submitting without BP number
   - Try selecting same tariff for current and requested
   - Try submitting without reason
   - Verify error messages appear

3. **Conditional Fields**
   - Select commercial tariff
   - Verify business type field appears
   - Select residential tariff
   - Verify business type field disappears

4. **Form Reset**
   - Fill form
   - Go back to service selection
   - Select tariff change again
   - Verify form is clean

## Comparison: Request Service vs Dedicated Page

### Request Service Page (Current Implementation)
- ✅ Integrated with other services
- ✅ Consistent navigation flow
- ✅ Simple form layout
- ✅ Quick access from sidebar
- ⚠️ Less visual appeal
- ⚠️ No tariff comparison features

### Dedicated Tariff Change Page
- ✅ Beautiful visual design
- ✅ Radio button tariff selection
- ✅ Processing timeline sidebar
- ✅ Required documents checklist
- ✅ Help section
- ⚠️ Separate navigation required

## Recommendation

Both pages are now available:
- **Use Request Service** (`/request-service`) for quick, integrated workflow
- **Use Dedicated Page** (`/tariff-change`) for detailed, guided experience

Users can access either based on their preference!

## Files Modified

- ✅ `frontend/vite-project/src/RolePages/Customer/Request_Service.jsx`
  - Added tariff change form state
  - Added validation logic
  - Added form fields UI
  - Added request payload handling

## Next Steps

1. ✅ Test the tariff change form thoroughly
2. ✅ Verify backend receives correct data structure
3. ✅ Check ticket creation and tracking
4. ✅ Test validation for all edge cases
5. ✅ Ensure responsive design works on mobile

---

**Status**: ✅ Complete and Ready to Use
**Version**: 1.0.0
**Last Updated**: 2026-05-29
