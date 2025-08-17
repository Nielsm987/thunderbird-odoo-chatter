# Odoo Chatter Integration for Thunderbird

A Thunderbird extension that allows you to manually log selected emails to the chatter of corresponding partners in your Odoo database.

## Features

- 🔍 **Manual Partner Detection**: Right-click to search for partners in Odoo based on sender email address
- 💬 **Chatter Integration**: Posts email content directly to partner chatter
- 🔔 **Smart Notifications**: Notifies when emails are logged or when senders are not found
- ⚙️ **Easy Configuration**: Simple setup interface for Odoo connection
- 🔒 **Secure Authentication**: Support for both password and API key authentication
- 👆 **User Control**: Only processes emails when you choose to

## How It Works

1. Select an email in Thunderbird
2. Right-click and choose **"Send to Odoo Chatter"**
3. The extension extracts the sender's email address
4. It searches your Odoo database for a partner with that email address
5. If found, it posts the email content to that partner's chatter
6. You get a notification confirming the action or reporting if no partner was found

## Requirements

- Mozilla Thunderbird 78.0 or later
- Odoo server with API access
- Valid Odoo user credentials with appropriate permissions
- Partners in Odoo with email addresses configured

## Installation

### From Source

1. Download or clone this repository
2. Open Thunderbird
3. Go to **Tools** → **Add-ons and Themes**
4. Click the gear icon (⚙️) and select **Debug Add-ons**
5. Click **Load Temporary Add-on**
6. Navigate to the extension directory and select `manifest.json`
7. The extension will be loaded and the settings page will open automatically

### Package Installation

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
   - **Odoo Server URL**: The full URL to your Odoo server (e.g., `https://your-company.odoo.com`)
   - **Database Name**: Your Odoo database name
   - **Username**: Your Odoo username (usually your email)
   - **Authentication Method**: Choose between "Username & Password" or "API Key"
   - **Password** (if using password authentication): Your Odoo password
   - **API Key** (if using API key authentication): Your Odoo API key (more secure)
3. Optionally enable notifications for unknown senders
4. Click **Test Connection** to verify your settings
5. Click **Save Settings** to store your configuration

### Testing the Connection

- Use the **Test Connection** button to verify your Odoo credentials
- You should see a success message with your user information
- If the test fails, check your credentials and server URL

## Usage

### Manual Operation

1. **Select an Email**: Click on any email in your Thunderbird inbox or folder
2. **Right-Click**: Right-click on the selected email
3. **Choose Action**: Select **"Send to Odoo Chatter"** from the context menu
4. **Wait for Result**: The extension will:
   - Extract the sender's email address
   - Search for a matching partner in Odoo
   - Post the email to the partner's chatter if found
   - Show a notification with the result

### Bulk Processing

- You can select multiple emails and process them all at once
- Each email will be processed individually
- You'll get separate notifications for each email

## Permissions

The extension requires the following permissions:

- **messagesRead**: To read email content
- **accountsRead**: To access email account information
- **storage**: To save configuration settings
- **activeTab**: For the options page
- **notifications**: To show status notifications
- **menus**: To add the right-click context menu
- **https://_/_**, **http://_/_**: To communicate with your Odoo server

## Troubleshooting

### Common Issues

#### Context Menu Not Appearing

- Verify the extension is enabled in Add-ons and Themes
- Try restarting Thunderbird
- Check that you're right-clicking on an email in the message list

#### Connection Test Fails

- Verify Odoo server URL is correct and accessible
- Check username and password/API key
- Ensure your Odoo user has API access permissions
- Test the URL in a web browser

#### No Partners Found

- Verify partners in Odoo have email addresses configured
- Check that email addresses match exactly (case-insensitive)
- Enable "Notify when sender is not found" to see when this happens

#### Extension Not Working

- Check the browser console for error messages (Ctrl+Shift+J)
- Verify the extension is enabled in Add-ons and Themes
- Try restarting Thunderbird
- Check that you have the minimum required Thunderbird version (78.0+)

### Debug Information

#### Browser Console

1. Open Thunderbird
2. Press **Ctrl+Shift+J** (or **Cmd+Shift+J** on Mac)
3. Look for messages starting with "Odoo Chatter Integration"

#### Extension Console

1. Go to **Tools** → **Add-ons and Themes**
2. Click the gear icon and select **Debug Add-ons**
3. Find the extension and click **Inspect**
4. Check the console for detailed error messages

## Security Notes

- Your Odoo credentials are stored locally in Thunderbird
- No data is transmitted to third parties
- Email content is only sent to your configured Odoo server
- The extension only processes emails when you manually trigger it

## API Key vs Password Authentication

**API Key (Recommended):**

- More secure than password authentication
- Can be revoked without changing your main password
- Provides better audit trails in Odoo
- To generate an API key in Odoo: Go to Settings → Users → Your User → API Keys

**Password Authentication:**

- Uses your regular Odoo login credentials
- Simpler setup but less secure
- Not recommended for production use

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source. Please check the license file for details.

## Support

For issues and questions:

1. Check the troubleshooting section above
2. Review the browser console for error messages
3. Verify your Odoo server configuration
4. Test the connection using the built-in test feature

## Version History

### 1.0.0

- Initial release
- Manual email processing with right-click context menu
- Partner detection and chatter integration
- Configuration interface with API key support
- Error handling and notifications
