// Background script for Odoo Chatter Integration - Manual Mode
console.log("Odoo Chatter Integration: Background script loaded (Manual Mode)");

// Create context menu when extension starts
messenger.runtime.onStartup.addListener(() => {
  console.log("🚀 Extension startup detected");
  createContextMenu();
});

messenger.runtime.onInstalled.addListener((details) => {
  console.log("🔧 Extension installed/updated:", details.reason);
  createContextMenu();
  
  if (details.reason === "install") {
    console.log("📄 Opening options page for first-time setup");
    // Open options page on first install
    messenger.tabs.create({
      url: messenger.runtime.getURL("options/options.html")
    });
  }
});

// Add menu click listener
messenger.menus.onClicked.addListener((info, tab) => {
  console.log("🖱️ Menu clicked:", info.menuItemId);
  handleContextMenuClick(info, tab);
});

// Create context menu for manual email processing
async function createContextMenu() {
  console.log("Attempting to create context menu...");
  
  try {
    // Remove existing menu items first
    await messenger.menus.removeAll();
    console.log("Existing menus removed");
    
    // Create context menu item for messages
    messenger.menus.create({
      id: "send-to-odoo-chatter",
      title: "Send to Odoo Chatter",
      contexts: ["message_list", "folder_pane"]
    });
    
    console.log("✅ Context menu created successfully");
  } catch (error) {
    console.error("❌ Error creating context menu:", error);
    
    // Fallback: try with simpler context
    try {
      console.log("Trying fallback context menu...");
      messenger.menus.create({
        id: "send-to-odoo-chatter-fallback",
        title: "Send to Odoo Chatter",
        contexts: ["all"]
      });
      console.log("✅ Fallback context menu created");
    } catch (fallbackError) {
      console.error("❌ Fallback context menu also failed:", fallbackError);
    }
  }
}

// Handle context menu click
async function handleContextMenuClick(info, tab) {
  console.log("Context menu clicked", info);
  
  // Only handle our menu items
  if (info.menuItemId !== "send-to-odoo-chatter" && info.menuItemId !== "send-to-odoo-chatter-fallback") {
    return;
  }
  
  try {
    // Get the selected message(s)
    const messageList = await messenger.mailTabs.getSelectedMessages(tab.id);
    
    if (!messageList || !messageList.messages || messageList.messages.length === 0) {
      showNotification("No Email Selected", "Please select an email to send to Odoo chatter");
      return;
    }
    
    // Process each selected message
    for (let message of messageList.messages) {
      await processEmailManually(message);
    }
    
  } catch (error) {
    console.error("Error handling context menu click:", error);
    showNotification("Error", "Failed to process selected email(s)");
  }
}

// Process a single email manually
async function processEmailManually(message) {
  console.log("Processing email manually:", message.subject);
  
  try {
    // Get full message details
    const fullMessage = await messenger.messages.getFull(message.id);
    const senderEmail = extractSenderEmail(fullMessage);
    
    if (!senderEmail) {
      showNotification("No Sender Email", `Could not extract sender email from: ${message.subject}`);
      return;
    }
    
    console.log("Sender email:", senderEmail);
    
    // Get Odoo configuration
    const config = await getOdooConfig();
    if (!config || !config.url || !config.database || !config.username) {
      showNotification("Configuration Error", "Please configure Odoo connection in extension settings");
      return;
    }
    
    // Check authentication credentials based on method
    if (config.authMethod === 'api_key' && !config.apiKey) {
      showNotification("Configuration Error", "API key not configured. Please check extension settings");
      return;
    }
    
    if (config.authMethod === 'password' && !config.password) {
      showNotification("Configuration Error", "Password not configured. Please check extension settings");
      return;
    }
    
    // Initialize Odoo API
    if (typeof OdooAPI === 'undefined') {
      showNotification("Error", "Odoo API module not loaded. Please try reloading the extension");
      return;
    }
    
    const odooApi = new OdooAPI(config);
    
    // Search for partner by email
    const partner = await odooApi.searchPartnerByEmail(senderEmail);
    
    if (partner) {
      console.log("Found partner:", partner.name, "ID:", partner.id);
      
      // Create chatter message
      const chatterMessage = formatChatterMessage(fullMessage, message);
      await odooApi.postToChatter(partner.id, chatterMessage);
      
      console.log("Successfully posted to chatter for partner:", partner.name);
      
      // Show success notification
      showNotification(
        `✅ Email sent to ${partner.name}'s chatter`, 
        `Subject: ${message.subject}`
      );
    } else {
      console.log("No partner found for email:", senderEmail);
      showNotification(
        "❌ Partner Not Found", 
        `No Odoo partner found for ${senderEmail}`
      );
    }
  } catch (error) {
    console.error("Error processing email manually:", error);
    showNotification("❌ Odoo Error", `Failed to communicate with Odoo: ${error.message}`);
  }
}

// Extract sender email from message
function extractSenderEmail(fullMessage) {
  try {
    // Try to get from headers first
    if (fullMessage.headers && fullMessage.headers.from) {
      const fromHeader = fullMessage.headers.from[0];
      const emailMatch = fromHeader.match(/<([^>]+)>/);
      if (emailMatch) {
        return emailMatch[1].toLowerCase();
      }
      // If no angle brackets, assume the whole thing is an email
      if (fromHeader.includes('@')) {
        return fromHeader.toLowerCase();
      }
    }
    
    // Fallback to parts if available
    if (fullMessage.parts && fullMessage.parts.length > 0) {
      const part = fullMessage.parts[0];
      if (part.headers && part.headers.from) {
        const fromHeader = part.headers.from[0];
        const emailMatch = fromHeader.match(/<([^>]+)>/);
        if (emailMatch) {
          return emailMatch[1].toLowerCase();
        }
        if (fromHeader.includes('@')) {
          return fromHeader.toLowerCase();
        }
      }
    }
    
    return null;
  } catch (error) {
    console.error("Error extracting sender email:", error);
    return null;
  }
}

// Format message for chatter
function formatChatterMessage(fullMessage, messageInfo) {
  const subject = messageInfo.subject || "No Subject";
  const date = new Date(messageInfo.date).toLocaleString();
  const sender = fullMessage.headers?.from?.[0] || "Unknown Sender";
  
  // Extract content with improved logic
  let content = "";
  try {
    console.log("📧 Extracting email content from message structure:", fullMessage);
    
    // Try multiple approaches to extract content
    content = extractEmailContent(fullMessage);
    
    if (!content) {
      console.log("📧 No content found in parts, checking direct body...");
      // Sometimes the body is directly on the message
      if (fullMessage.body) {
        content = fullMessage.body;
      }
    }
    
    console.log("📧 Extracted content length:", content.length);
    console.log("📧 Content preview:", content.substring(0, 200) + "...");
    
  } catch (error) {
    console.error("📧 Error extracting email content:", error);
  }
  
  // Clean and truncate content if too long
  if (content) {
    // Remove excessive whitespace and normalize line breaks
    content = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    content = content.replace(/\n{3,}/g, '\n\n'); // Max 2 consecutive line breaks
    content = content.trim();
    
    // Truncate if too long
    if (content.length > 1000) {
      content = content.substring(0, 1000) + "\n\n[Content truncated...]";
    }
  }
  
  // Convert to HTML format for Odoo chatter (preserves line breaks)
  const htmlMessage = `
<p><strong>📧 Email logged via Thunderbird</strong></p>
<p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
<p><strong>From:</strong> ${escapeHtml(sender)}</p>
<p><strong>Date:</strong> ${escapeHtml(date)}</p>
<p><strong>Content:</strong></p>
<div style="white-space: pre-wrap; font-family: monospace; background-color: #f8f9fa; padding: 10px; border-left: 3px solid #007cba;">
${escapeHtml(content || "No content available").replace(/\n/g, '<br>')}
</div>
<hr>
<p><em>Manually logged by Odoo Chatter Integration</em></p>
  `.trim();
  
  return htmlMessage;
}

// Helper function to escape HTML characters
function escapeHtml(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Enhanced content extraction function
function extractEmailContent(message) {
  console.log("📧 Starting content extraction...");
  
  // If the message has no parts, check if it has direct body content
  if (!message.parts && message.body) {
    console.log("📧 Found direct body content");
    return message.body;
  }
  
  if (!message.parts || !Array.isArray(message.parts)) {
    console.log("📧 No parts found in message");
    return "";
  }
  
  console.log("📧 Found", message.parts.length, "parts");
  
  let textContent = "";
  let htmlContent = "";
  
  // Function to recursively search parts
  function searchParts(parts) {
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      console.log(`📧 Examining part ${i}:`, {
        contentType: part.contentType,
        hasBody: !!part.body,
        hasParts: !!part.parts,
        bodyLength: part.body ? part.body.length : 0
      });
      
      if (part.contentType) {
        // Prefer plain text
        if (part.contentType.includes("text/plain") && part.body) {
          console.log("📧 Found text/plain content");
          textContent = part.body;
        }
        // Fallback to HTML
        else if (part.contentType.includes("text/html") && part.body && !textContent) {
          console.log("📧 Found text/html content");
          htmlContent = part.body;
        }
      }
      
      // Recursively search nested parts
      if (part.parts && Array.isArray(part.parts)) {
        console.log("📧 Searching nested parts...");
        searchParts(part.parts);
      }
    }
  }
  
  searchParts(message.parts);
  
  // Return text content if available, otherwise try to extract text from HTML
  if (textContent) {
    console.log("📧 Returning text content");
    return textContent;
  } else if (htmlContent) {
    console.log("📧 Returning HTML content (will be processed)");
    return extractTextFromHtml(htmlContent);
  }
  
  console.log("📧 No usable content found");
  return "";
}

// Extract text from HTML content
function extractTextFromHtml(html) {
  try {
    // Simple HTML to text conversion
    let text = html;
    
    // Remove script and style elements
    text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    
    // Convert line breaks
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<\/p>/gi, '\n\n');
    text = text.replace(/<\/div>/gi, '\n');
    
    // Remove HTML tags
    text = text.replace(/<[^>]+>/g, '');
    
    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ');
    text = text.replace(/&amp;/g, '&');
    text = text.replace(/&lt;/g, '<');
    text = text.replace(/&gt;/g, '>');
    text = text.replace(/&quot;/g, '"');
    
    // Clean up whitespace
    text = text.replace(/\n\s*\n/g, '\n\n');
    text = text.trim();
    
    return text;
  } catch (error) {
    console.error("📧 Error extracting text from HTML:", error);
    return html; // Return original if extraction fails
  }
}

// Get Odoo configuration from storage
async function getOdooConfig() {
  try {
    const result = await messenger.storage.local.get([
      'odooUrl', 'odooDatabase', 'odooUsername', 'odooPassword', 'odooApiKey', 'authMethod', 'notifyUnknownSenders'
    ]);
    
    return {
      url: result.odooUrl,
      database: result.odooDatabase,
      username: result.odooUsername,
      password: result.odooPassword,
      apiKey: result.odooApiKey,
      authMethod: result.authMethod || 'password',
      notifyUnknownSenders: result.notifyUnknownSenders || false
    };
  } catch (error) {
    console.error("Error getting Odoo config:", error);
    return null;
  }
}

// Show notification
function showNotification(title, message) {
  try {
    messenger.notifications.create({
      type: "basic",
      title: title,
      message: message
    });
  } catch (error) {
    console.error("Error showing notification:", error);
  }
}