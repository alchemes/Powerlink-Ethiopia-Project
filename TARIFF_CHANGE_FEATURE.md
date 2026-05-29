# Tariff Change Request Feature

## Overview
The Tariff Change Request feature allows customers to request changes to their electricity tariff plan based on their consumption needs and usage patterns.

## Features

### 1. **Comprehensive Tariff Plans**
Six different tariff categories:
- **Residential - Low Usage** (0-50 kWh/month) - 0.85 ETB/kWh
- **Residential - Medium Usage** (51-200 kWh/month) - 1.20 ETB/kWh
- **Residential - High Usage** (200+ kWh/month) - 1.85 ETB/kWh
- **Commercial - Small Business** (0-500 kWh/month) - 2.10 ETB/kWh
- **Commercial - Medium Business** (501-2000 kWh/month) - 2.45 ETB/kWh
- **Industrial** (2000+ kWh/month) - 2.80 ETB/kWh

### 2. **User-Friendly Interface**
- Visual tariff plan selection with radio buttons
- Color-coded current vs requested tariff
- Real-time form validation
- Responsive design for all devices
- Success confirmation with auto-redirect

### 3. **Required Information**
- BP/PB Number (Business Partner/Personal Business Number)
- Current tariff plan
- Requested tariff plan
- Average monthly consumption (kWh)
- Reason for change
- Business type (for commercial/industrial)
- Additional notes (optional)

### 4. **Processing Information**
The sidebar provides:
- **Processing timeline**: 5-7 business days total
  - Review: 1-2 days
  - Approval: 2-3 days
  - Implementation: 1-2 days
- **Required documents** (may be requested):
  - Valid ID copy
  - Recent electricity bill
  - Business license (commercial)
  - Load calculation (industrial)

## File Structure

```
frontend/vite-project/src/RolePages/Customer/
├── TariffChangeRequest.jsx    # New comprehensive tariff change page
└── UpgradeTariff.jsx          # Legacy simple upgrade page (kept for backward compatibility)
```

## Routes

- `/tariff-change` - New comprehensive tariff change request page
- `/tariff-upgrade` - Legacy simple upgrade page

## API Integration

### Endpoint
```
POST /api/service-requests
```

### Payload Structure
```json
{
  "service_type": "tariff-change",
  "bp_number": "BP123456",
  "description": "Tariff change request from Residential - Low Usage to Residential - Medium Usage",
  "requested_by": 123,
  "priority": "medium",
  "details": {
    "currentTariff": "residential-low",
    "currentTariffName": "Residential - Low Usage",
    "requestedTariff": "residential-medium",
    "requestedTariffName": "Residential - Medium Usage",
    "reason": "Increased household size",
    "monthlyConsumption": "150",
    "businessType": "",
    "additionalNotes": "Added new appliances"
  }
}
```

## Usage

### For Customers
1. Navigate to Dashboard
2. Click "Upgrade Tariff" button or go to `/tariff-change`
3. Fill in the required information:
   - Enter BP/PB number
   - Select current tariff plan
   - Select desired tariff plan
   - Enter average monthly consumption
   - Select reason for change
   - Add any additional notes
4. Submit the request
5. Track request status in the Tickets page

### For Supervisors
1. Tariff change requests appear in the "Manage Requests" page
2. Review the request details including:
   - Customer information
   - Current and requested tariff
   - Reason and consumption data
3. Approve or reject the request
4. Assign to technician if physical inspection needed

### For Admins
1. View all tariff change requests in the Reports section
2. Monitor processing times and approval rates
3. Generate analytics on tariff migration patterns

## Validation Rules

1. **BP/PB Number**: Required, must be valid format
2. **Current Tariff**: Required, must select one option
3. **Requested Tariff**: Required, must be different from current
4. **Monthly Consumption**: Required, must be numeric
5. **Reason**: Required, must select from predefined options
6. **Business Type**: Required only for commercial/industrial tariffs

## Design Features

### Visual Design
- Modern card-based layout
- Color-coded tariff plans for easy identification
- Responsive grid system
- Smooth animations and transitions
- Clear visual hierarchy

### UX Features
- Real-time validation feedback
- Clear error messages
- Loading states
- Success confirmation
- Auto-redirect after submission
- Help sidebar with processing info

### Accessibility
- Semantic HTML
- ARIA labels
- Keyboard navigation support
- Screen reader friendly
- High contrast colors

## Backend Requirements

The backend must support:
1. Service request creation with type `tariff-change`
2. BP/PB number validation
3. Request status tracking
4. Notification system for status updates
5. Document upload capability (for required documents)

## Future Enhancements

1. **Tariff Calculator**: Help users estimate costs for different tariff plans
2. **Consumption History**: Show historical consumption data
3. **Smart Recommendations**: AI-powered tariff suggestions based on usage patterns
4. **Document Upload**: Allow users to upload required documents directly
5. **Real-time Status**: WebSocket integration for live status updates
6. **Cost Comparison**: Side-by-side cost comparison of tariff plans
7. **Approval Workflow**: Multi-level approval for high-value changes
8. **Automated Validation**: Automatic BP/PB number verification

## Testing Checklist

- [ ] Form validation works correctly
- [ ] All tariff plans are selectable
- [ ] BP/PB number validation
- [ ] API integration successful
- [ ] Success/error messages display properly
- [ ] Responsive design on mobile/tablet/desktop
- [ ] Navigation works correctly
- [ ] Loading states display properly
- [ ] Auto-redirect after submission
- [ ] Error handling for network failures

## Support

For issues or questions:
- Check the Help section in the sidebar
- Contact customer service
- Submit a support ticket

## Notes

- The old `UpgradeTariff.jsx` component is kept for backward compatibility
- The new `TariffChangeRequest.jsx` provides a much more comprehensive experience
- Both routes are available but `/tariff-change` is recommended
- Processing times may vary based on request complexity and documentation requirements
