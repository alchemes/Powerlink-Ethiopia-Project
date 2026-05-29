# Tariff Change Request - Quick Start Guide

## What Was Created

✅ **New Comprehensive Tariff Change Request Page**
- Location: `frontend/vite-project/src/RolePages/Customer/TariffChangeRequest.jsx`
- Route: `/tariff-change`
- Features: Full-featured tariff change request form with 6 tariff plans

## How to Access

### For Customers:
1. Login to your account
2. Go to Dashboard
3. Click the "Upgrade Tariff" button (yellow button in header)
4. Or navigate directly to: `http://localhost:5173/tariff-change`

### Direct URL:
```
http://localhost:5173/tariff-change
```

## Available Tariff Plans

| Plan | Category | Rate | Usage Range |
|------|----------|------|-------------|
| Residential - Low | Residential | 0.85 ETB/kWh | 0-50 kWh/month |
| Residential - Medium | Residential | 1.20 ETB/kWh | 51-200 kWh/month |
| Residential - High | Residential | 1.85 ETB/kWh | 200+ kWh/month |
| Commercial - Small | Commercial | 2.10 ETB/kWh | 0-500 kWh/month |
| Commercial - Medium | Commercial | 2.45 ETB/kWh | 501-2000 kWh/month |
| Industrial | Industrial | 2.80 ETB/kWh | 2000+ kWh/month |

## Form Fields

### Required:
- ✅ BP/PB Number
- ✅ Current Tariff Plan (select from 6 options)
- ✅ Requested Tariff Plan (select from 6 options)
- ✅ Average Monthly Consumption (kWh)
- ✅ Reason for Change (dropdown)

### Optional:
- Business Type (required for commercial/industrial)
- Additional Notes

## Processing Timeline

1. **Review**: 1-2 days
2. **Approval**: 2-3 days
3. **Implementation**: 1-2 days
4. **Total**: 5-7 business days

## Key Features

### Visual Design
- 🎨 Modern card-based layout
- 🎯 Color-coded tariff selection (blue for current, green for requested)
- 📱 Fully responsive (mobile, tablet, desktop)
- ✨ Smooth animations and transitions

### User Experience
- ⚡ Real-time form validation
- 🔔 Clear error messages
- ⏳ Loading states
- ✅ Success confirmation with auto-redirect
- 📊 Processing timeline sidebar
- 📄 Required documents checklist
- 💬 Help section

### Technical
- 🔗 Integrated with existing API (`/api/service-requests`)
- 🔐 Token-based authentication
- 📡 Axios for API calls
- 🎭 Lucide React icons
- 🎨 Tailwind CSS styling

## Testing the Feature

1. **Start the servers:**
   ```bash
   # Backend
   cd backend && npm run dev
   
   # Frontend
   cd frontend/vite-project && npm run dev
   ```

2. **Login as a customer**

3. **Navigate to tariff change:**
   - Click "Upgrade Tariff" button on dashboard
   - Or go to: `http://localhost:5173/tariff-change`

4. **Fill the form:**
   - Enter BP/PB number (e.g., "BP123456")
   - Select current tariff
   - Select different requested tariff
   - Enter monthly consumption (e.g., "150")
   - Select a reason
   - Add notes (optional)

5. **Submit and verify:**
   - Click "SUBMIT REQUEST"
   - Should see success message
   - Auto-redirects to tickets page
   - Check ticket appears in the list

## API Endpoint

```javascript
POST /api/service-requests

Headers:
{
  "Authorization": "Bearer <token>",
  "Content-Type": "application/json"
}

Body:
{
  "service_type": "tariff-change",
  "bp_number": "BP123456",
  "description": "Tariff change request from X to Y",
  "requested_by": 123,
  "priority": "medium",
  "details": {
    "currentTariff": "residential-low",
    "requestedTariff": "residential-medium",
    "reason": "Increased household size",
    "monthlyConsumption": "150",
    "businessType": "",
    "additionalNotes": "Added new appliances"
  }
}
```

## Troubleshooting

### Form won't submit
- ✅ Check all required fields are filled
- ✅ Ensure current and requested tariffs are different
- ✅ Verify BP/PB number is entered
- ✅ Check browser console for errors

### API errors
- ✅ Verify backend is running on port 5000
- ✅ Check authentication token is valid
- ✅ Ensure database connection is working
- ✅ Check backend logs for errors

### Styling issues
- ✅ Ensure Tailwind CSS is properly configured
- ✅ Check Lucide React icons are installed
- ✅ Verify all imports are correct

## Files Modified/Created

### Created:
- ✅ `frontend/vite-project/src/RolePages/Customer/TariffChangeRequest.jsx`
- ✅ `TARIFF_CHANGE_FEATURE.md`
- ✅ `TARIFF_CHANGE_QUICK_START.md`

### Modified:
- ✅ `frontend/vite-project/src/App.jsx` (added route)

### Existing (unchanged):
- ✅ `frontend/vite-project/src/RolePages/Customer/UpgradeTariff.jsx` (legacy)
- ✅ `frontend/vite-project/src/config/api.js` (already had endpoints)
- ✅ `backend/routes/service-requests.js` (already supports tariff-change)

## Next Steps

1. **Test the feature thoroughly**
2. **Customize tariff rates** if needed (edit the `tariffPlans` array)
3. **Add more reason options** if needed (edit `reasonOptions` array)
4. **Integrate with payment system** (if tariff changes require fees)
5. **Add document upload** capability for required documents
6. **Implement email notifications** for status updates

## Support

Need help? Check:
- 📖 Full documentation: `TARIFF_CHANGE_FEATURE.md`
- 🐛 Backend logs: `backend/server.js`
- 🔍 Browser console for frontend errors
- 📊 Network tab for API call details

---

**Status**: ✅ Ready to use
**Version**: 1.0.0
**Last Updated**: 2026-05-29
