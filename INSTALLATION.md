# Installation Guide - Odoo Chatter Integration for Thunderbird

## Quick Start

### Prerequisites

- Mozilla Thunderbird 78.0 or later
- Odoo server with API access
- Valid Odoo user credentials

### Installation Steps

#### Method 1: Development Installation (Recommended for testing)

1. Download or clone this repository
2. Open Thunderbird
3. Go to **Tools** → **Add-ons and Themes**
4. Click the gear icon (⚙️) and select **Debug Add-ons**
5. Click **Load Temporary Add-on**
6. Navigate to the extension directory and select `manifest.json`
7. The extension will be loaded and the settings page will open automatically

#### Method 2: Package Installation

1. Run the package script: `./package.sh`
2. Open Thunderbird
3. Go to **Tools** → **Add-ons and Themes**
4. Click the gear icon (⚙️) and select **Install Add-on From File**
5. Select the generated `odoo-chatter-integration.xpi` file
6. Follow the installation prompts

## Configuration

### Initial Setup

1. After installation, the settings page will open automatically
2. Fill in your Odoo connection details:
   - **Odoo Server URL**: Your Odoo server URL (e.g., `https://your-company.odoo.com`)
   - **Database Name**: Your Odoo database name
   - **Username**: Your Odoo username (usually your email)
   - **Authentication Method**: Choose between "Username & Password" or "API Key"
   - **Password** (if using password authentication): Your Odoo password
   - **API Key** (if using API key authentication): Your Odoo API key (recommended for better security)
3. Optionally enable notifications for unknown senders
4. Click **Test Connection** to verify your settings
5. Click **Save Settings** to store your configuration

### API Key vs Password Authentication

**API Key (Recommended):**

- More secure than password authentication
- Can be revoked without changing your main password
- Provides better audit trails in Odoo
- To generate an API key in Odoo: Go to Settings → Users → Your User → API Keys

**Password Authentication:**

- Uses your regular Odoo login credentials
- Simpler setup but less secure
- Not recommended for production use

### Testing the Connection

- Use the **Test Connection** button to verify your Odoo credentials
- You should see a success message with your user information
- If the test fails, check your credentials and server URL

## What to Expect When Working

### Extension Load Sequence

1. **Extension Installation**: You should see the options page open automatically
2. **Background Script**: Browser console shows "Background script loaded (Manual Mode)"
3. **Menu Creation**: Console shows "Context menu created successfully"
4. **Right-Click Menu**: "Send to Odoo Chatter" appears when right-clicking on emails

### Correct Right-Click Behavior

**Where to Right-Click:**

- ✅ **Message List**: On the email subject/sender line in your inbox or folders
- ✅ **Selected Email**: After clicking to select an email, right-click on it
- ❌ **Reading Pane**: Don't right-click in the email content area
- ❌ **Empty Space**: Don't right-click in empty areas of the interface
- ❌ **Folder List**: Don't right-click on folder names

**What You Should See:**

- A context menu with "Send to Odoo Chatter" option
- The menu should appear immediately when right-clicking
- Other standard Thunderbird menu items should also be present

### Processing Flow

1. **Open Thunderbird** and navigate to your email folders
2. **Select an Email**: Click on any email you want to send to Odoo chatter
3. **Right-Click**: Right-click on the selected email to open the context menu
4. **Choose "Send to Odoo Chatter"**: Select this option from the context menu
5. **Wait for Processing**: The extension will:
   - Extract the sender's email address
   - Search for a matching partner in Odoo
   - Post the email content to the partner's chatter if found
   - Show a notification with the result

### Processing Multiple Emails

- You can select multiple emails (Ctrl+Click or Shift+Click)
- Right-click and choose "Send to Odoo Chatter"
- Each email will be processed individually
- You'll receive separate notifications for each email

### What Happens When You Click the Button

1. **Email Analysis**: The extension extracts the sender's email address
2. **Partner Search**: Searches your Odoo database for a partner with that email
3. **Chatter Posting**: If a partner is found, posts the email content to their chatter
4. **Notification**: Shows success or failure notification

## Quick Diagnostic

### Is the Extension Loaded?

1. Open Browser Console (Ctrl+Shift+J)
2. Look for: `🚀 Extension startup detected`
3. **If missing**: Extension didn't load properly - restart Thunderbird

### Is the Menu Created?

1. Look for: `✅ Context menu created successfully`
2. **If missing**: Menu creation failed - check for error messages above this line

### Is the Menu Working?

1. Right-click on an email in the message list
2. Look for: `🖱️ Menu clicked:` in the console
3. **If missing**: Menu isn't responding - try different email locations

### Is Odoo API Working?

1. Go to extension options page
2. Fill in connection details and click "Test Connection"
3. **If "OdooAPI is not a constructor"**: Refresh the page (Ctrl+F5)
4. **If "Session expired"**: Check your credentials and server URL

## Troubleshooting

### Common Issues

#### "Send to Odoo Chatter" Button Not Visible

**Step 1: Verify Extension Status**

- Go to **Tools** → **Add-ons and Themes**
- Find "Odoo Chatter Integration" in the list
- Make sure it shows as "Enabled" (not "Disabled")
- If disabled, click "Enable"

**Step 2: Check Extension Loading**

- Press **Ctrl+Shift+J** (or **Cmd+Shift+J** on Mac) to open Browser Console
- Look for messages starting with "Odoo Chatter Integration:"
- You should see: "Background script loaded (Manual Mode)" and "Context menu created successfully"
- If you see error messages, note them for troubleshooting

**Step 3: Verify Right-Click Location**

- **✅ Correct**: Right-click directly ON an email in the message list (the email subject/sender line)
- **❌ Incorrect**: Right-clicking in empty space, on folders, or in the reading pane
- **Try**: Select an email first (single click), then right-click on the selected email

**Step 4: Try Different Email Locations**

- Try right-clicking on emails in different folders (Inbox, Sent, etc.)
- Try with both read and unread emails
- Make sure you're in the main Thunderbird window (not compose window)

**Step 5: Force Menu Refresh**

- Go to **Tools** → **Add-ons and Themes**
- Find the extension and click "Disable"
- Wait 2 seconds, then click "Enable"
- Check the browser console again for loading messages

**Step 6: Use Debug Mode**

- Go to **Tools** → **Add-ons and Themes**
- Click the gear icon (⚙️) and select **Debug Add-ons**
- Find "Odoo Chatter Integration" and click **Inspect**
- Check the console for any error messages
- Look for any JavaScript errors when right-clicking

**Step 7: Restart Thunderbird**

- Close Thunderbird completely
- Reopen Thunderbird
- Check if the menu item appears after restart

#### Connection Test Fails

**"OdooAPI is not a constructor" Error:**

- This means the Odoo API module didn't load properly
- **Solution 1**: Refresh the options page (Ctrl+F5 or Cmd+Shift+R)
- **Solution 2**: Disable and re-enable the extension
- **Solution 3**: Restart Thunderbird completely
- **Check**: Open browser console (Ctrl+Shift+J) and look for JavaScript loading errors

**"Session expired" or "Failed to connect to Odoo API" Errors:**

- **Check Server URL**: Verify your Odoo server URL is correct and accessible
- **Test URL**: Open the Odoo server URL in a web browser to verify it works
- **Check Credentials**: Verify your username and password/API key are correct
- **Database Name**: Ensure the database name is exactly correct (case-sensitive)
- **Permissions**: Ensure your Odoo user has API access permissions
- **Network**: Check if there are firewall or proxy issues blocking the connection
- **CORS**: Some Odoo installations may have CORS restrictions

**API Key Authentication Issues:**

- **Generate New API Key**: In Odoo, go to Settings → Users → Your User → API Keys
- **Copy Full Key**: Make sure you copied the complete API key without extra spaces
- **Key Format**: API keys are usually long strings (32+ characters)
- **User Permissions**: Ensure your user account has the necessary permissions
- **Odoo Version**: API key support varies by Odoo version (works best in Odoo 13+)
- **Alternative**: If API key fails, try using password authentication instead

**"Session Expired" with API Key:**

- This usually means the API key authentication method isn't working properly
- **Solution 1**: Try switching to "Username & Password" authentication method
- **Solution 2**: Regenerate your API key in Odoo
- **Solution 3**: Check if your Odoo installation supports API keys (some custom installations disable this)
- **Check Odoo Version**: API keys require Odoo 13.0 or later
- **Check XML-RPC**: Some installations disable XML-RPC endpoints required for API keys

**"Access Denied" with API Key:**

- This typically means your API key doesn't have sufficient permissions
- **Check API Key**: Verify the API key is correctly copied (no extra spaces or characters)
- **User Permissions**: Ensure your user has "API Access" permission in Odoo
- **Database Access**: Verify the user has access to the specified database
- **Recommended**: Switch to password authentication if API key continues to fail

**Password Authentication Issues:**

- **Two-Factor Authentication**: If enabled, you may need to use an app-specific password
- **Special Characters**: Ensure password special characters are entered correctly
- **Account Status**: Verify your account is active and not locked

#### No Partners Found

- **Email Addresses**: Verify partners in Odoo have email addresses configured
- **Exact Match**: Email addresses must match exactly (case-insensitive)
- **Notifications**: Enable "Notify when sender is not found" to see when this happens
- **Partner Setup**: Check that the sender's email exists as a partner in Odoo

#### Extension Not Responding

- **Browser Console**: Check for error messages (Ctrl+Shift+J)
- **Extension Status**: Verify the extension is enabled and loaded
- **Thunderbird Version**: Ensure you have Thunderbird 78.0 or later
- **Restart**: Try restarting Thunderbird

### Debug Information

### Debug Information

#### Browser Console Messages to Look For

**Successful Loading:**

```
🚀 Extension startup detected
Attempting to create context menu...
Existing menus removed
✅ Context menu created successfully
```

**Common Error Messages:**

```
❌ Error creating context menu: [error details]
Failed to load Odoo API module: [error details]
OdooAPI is not a constructor
Odoo API module not loaded
```

**Right-Click Menu Debugging:**
If the "Send to Odoo Chatter" option doesn't appear, check the console for these specific messages:

- Look for "✅ Context menu created successfully" - if missing, the menu creation failed
- Look for "🖱️ Menu clicked:" when you right-click - if missing, the menu isn't working
- Look for "❌ Error creating context menu:" followed by error details

#### Manual Testing Steps

1. **Console Test**: Open Browser Console (Ctrl+Shift+J) and run:

   ```javascript
   messenger.menus.create({
     id: "test-menu",
     title: "Test Menu Item",
     contexts: ["all"],
   });
   ```

2. **Background Script Test**: In the console, check if the extension is loaded:

   ```javascript
   console.log("Extension running:", typeof messenger !== "undefined");
   ```

3. **Menu Context Test**: Try creating a menu with different contexts:
   ```javascript
   messenger.menus.create({
     id: "debug-menu",
     title: "Debug Menu",
     contexts: ["message_list", "folder_pane", "all"],
   });
   ```

#### Browser Console

1. Open Thunderbird
2. Press **Ctrl+Shift+J** (or **Cmd+Shift+J** on Mac)
3. Look for messages starting with "Odoo Chatter Integration"
4. Check for any error messages when clicking the button

#### Extension Console

1. Go to **Tools** → **Add-ons and Themes**
2. Click the gear icon and select **Debug Add-ons**
3. Find the extension and click **Inspect**
4. Check the console for detailed error messages

### Permissions Required

The extension needs these permissions:

- **messagesRead**: To read email content
- **accountsRead**: To access email account information
- **storage**: To save configuration settings
- **notifications**: To show status notifications
- **menus**: To add the right-click context menu
- **activeTab**: For the options page
- **https://_/_**, **http://_/_**: To communicate with Odoo server

## Security Notes

- Your Odoo credentials are stored locally in Thunderbird
- No data is transmitted to third parties
- Email content is only sent to your configured Odoo server
- The extension only processes emails when you manually trigger it
- API key authentication is recommended for better security

## Testing Your Setup

### Step-by-Step Test

1. **Configure the Extension**: Complete the setup in the options page
2. **Test Connection**: Use the "Test Connection" button to verify your Odoo connection
3. **Find a Test Email**: Locate an email from someone who exists as a partner in your Odoo
4. **Right-Click Test**: Right-click on the email and select "Send to Odoo Chatter"
5. **Check Notification**: You should see a success notification
6. **Verify in Odoo**: Log into Odoo and check the partner's chatter for the email

### What to Expect

- **Success**: Green notification showing partner name and email subject
- **Partner Not Found**: Red notification indicating no matching partner
- **Error**: Red notification with error details if something went wrong

## Uninstallation

To remove the extension:

1. Go to **Tools** → **Add-ons and Themes**
2. Find "Odoo Chatter Integration"
3. Click the three dots menu and select **Remove**
4. Restart Thunderbird if prompted

Your stored settings will be automatically cleaned up when the extension is removed.

## Support

If you encounter issues:

1. Check this troubleshooting guide
2. Review the browser console for error messages
3. Verify your Odoo server configuration
4. Test the connection using the built-in test feature
5. Ensure you're following the correct usage steps (right-click → "Send to Odoo Chatter")
