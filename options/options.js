// Options page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Load saved settings
    loadSettings();
    
    // Set up event listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Form submission
    document.getElementById('settingsForm').addEventListener('submit', saveSettings);
    
    // Test connection button
    document.getElementById('testConnection').addEventListener('click', testConnection);
    
    // Reset settings button
    document.getElementById('resetSettings').addEventListener('click', resetSettings);
    
    // Authentication method change
    document.getElementById('authMethod').addEventListener('change', toggleAuthMethod);
    
    // About modal
    document.getElementById('aboutLink').addEventListener('click', showAboutModal);
    document.querySelector('.close').addEventListener('click', hideAboutModal);
    document.getElementById('aboutModal').addEventListener('click', function(e) {
        if (e.target === this) {
            hideAboutModal();
        }
    });
}

async function loadSettings() {
    try {
        const settings = await messenger.storage.local.get([
            'odooUrl',
            'odooDatabase',
            'odooUsername',
            'odooPassword',
            'odooApiKey',
            'authMethod',
            'notifyUnknownSenders'
        ]);
        
        // Populate form fields
        document.getElementById('odooUrl').value = settings.odooUrl || '';
        document.getElementById('odooDatabase').value = settings.odooDatabase || '';
        document.getElementById('odooUsername').value = settings.odooUsername || '';
        document.getElementById('odooPassword').value = settings.odooPassword || '';
        document.getElementById('odooApiKey').value = settings.odooApiKey || '';
        document.getElementById('authMethod').value = settings.authMethod || 'password';
        document.getElementById('notifyUnknownSenders').checked = settings.notifyUnknownSenders || false;
        
        // Set up authentication method display
        toggleAuthMethod();
        
        console.log('Settings loaded successfully');
    } catch (error) {
        console.error('Error loading settings:', error);
        showStatusMessage('Error loading settings', 'error');
    }
}

async function saveSettings(event) {
    event.preventDefault();
    
    const saveButton = document.getElementById('saveSettings');
    const buttonText = saveButton.querySelector('.btn-text');
    const buttonSpinner = saveButton.querySelector('.btn-spinner');
    
    // Show loading state
    saveButton.disabled = true;
    buttonText.style.display = 'none';
    buttonSpinner.style.display = 'inline';
    
    try {
        const formData = new FormData(event.target);
        const authMethod = formData.get('authMethod');
        const settings = {
            odooUrl: formData.get('odooUrl').trim(),
            odooDatabase: formData.get('odooDatabase').trim(),
            odooUsername: formData.get('odooUsername').trim(),
            authMethod: authMethod,
            notifyUnknownSenders: formData.get('notifyUnknownSenders') === 'on'
        };
        
        // Add authentication credentials based on method
        if (authMethod === 'api_key') {
            settings.odooApiKey = formData.get('odooApiKey');
            settings.odooPassword = ''; // Clear password when using API key
        } else {
            settings.odooPassword = formData.get('odooPassword');
            settings.odooApiKey = ''; // Clear API key when using password
        }
        
        // Validate required fields
        const requiredFields = ['odooUrl', 'odooDatabase', 'odooUsername'];
        if (authMethod === 'api_key') {
            requiredFields.push('odooApiKey');
        } else {
            requiredFields.push('odooPassword');
        }
        
        for (const field of requiredFields) {
            if (!settings[field.replace('odoo', '').toLowerCase()] && !settings[field]) {
                throw new Error('Please fill in all required fields');
            }
        }
        
        if (!settings.odooUrl || !settings.odooDatabase || !settings.odooUsername) {
            throw new Error('Please fill in all required fields');
        }
        
        if (authMethod === 'api_key' && !settings.odooApiKey) {
            throw new Error('Please provide an API key');
        }
        
        if (authMethod === 'password' && !settings.odooPassword) {
            throw new Error('Please provide a password');
        }
        
        // Validate URL format
        try {
            new URL(settings.odooUrl);
        } catch {
            throw new Error('Please enter a valid URL for the Odoo server');
        }
        
        // Save settings
        await messenger.storage.local.set(settings);
        
        showStatusMessage('Settings saved successfully!', 'success');
        console.log('Settings saved:', settings);
        
    } catch (error) {
        console.error('Error saving settings:', error);
        showStatusMessage(`Error: ${error.message}`, 'error');
    } finally {
        // Reset button state
        saveButton.disabled = false;
        buttonText.style.display = 'inline';
        buttonSpinner.style.display = 'none';
    }
}

async function testConnection() {
    const testButton = document.getElementById('testConnection');
    const buttonText = testButton.querySelector('.btn-text');
    const buttonSpinner = testButton.querySelector('.btn-spinner');
    const testResult = document.getElementById('testResult');
    
    // Show loading state
    testButton.disabled = true;
    buttonText.style.display = 'none';
    buttonSpinner.style.display = 'inline';
    testResult.style.display = 'none';
    
    try {
        // Get current form values
        const authMethod = document.getElementById('authMethod').value;
        const config = {
            url: document.getElementById('odooUrl').value.trim(),
            database: document.getElementById('odooDatabase').value.trim(),
            username: document.getElementById('odooUsername').value.trim(),
            authMethod: authMethod
        };
        
        if (authMethod === 'api_key') {
            config.apiKey = document.getElementById('odooApiKey').value;
        } else {
            config.password = document.getElementById('odooPassword').value;
        }
        
        // Validate required fields
        const requiredFields = ['url', 'database', 'username'];
        if (authMethod === 'api_key') {
            requiredFields.push('apiKey');
        } else {
            requiredFields.push('password');
        }
        
        for (const field of requiredFields) {
            if (!config[field]) {
                throw new Error('Please fill in all connection fields before testing');
            }
        }
        
        // Validate URL format
        try {
            new URL(config.url);
        } catch {
            throw new Error('Please enter a valid URL for the Odoo server');
        }

        // Test Odoo API connection
        if (typeof OdooAPI === 'undefined') {
            throw new Error('Odoo API module not loaded. Please refresh the page and try again.');
        }
        
        const odooApi = new OdooAPI(config);
        const result = await odooApi.testConnection();        if (result.success) {
            testResult.className = 'test-result success';
            testResult.innerHTML = `
                ✅ <strong>Connection successful!</strong><br>
                Connected as: ${result.user.name} (${result.user.login})
            `;
        } else {
            throw new Error(result.error);
        }
        
    } catch (error) {
        console.error('Connection test failed:', error);
        testResult.className = 'test-result error';
        testResult.innerHTML = `
            ❌ <strong>Connection failed:</strong><br>
            ${error.message}
        `;
    } finally {
        // Reset button state and show result
        testButton.disabled = false;
        buttonText.style.display = 'inline';
        buttonSpinner.style.display = 'none';
        testResult.style.display = 'block';
    }
}

function toggleAuthMethod() {
    const authMethod = document.getElementById('authMethod').value;
    const passwordGroup = document.getElementById('passwordGroup');
    const apiKeyGroup = document.getElementById('apiKeyGroup');
    const passwordField = document.getElementById('odooPassword');
    const apiKeyField = document.getElementById('odooApiKey');
    
    if (authMethod === 'api_key') {
        passwordGroup.style.display = 'none';
        apiKeyGroup.style.display = 'block';
        passwordField.required = false;
        apiKeyField.required = true;
    } else {
        passwordGroup.style.display = 'block';
        apiKeyGroup.style.display = 'none';
        passwordField.required = true;
        apiKeyField.required = false;
    }
}

async function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to defaults? This action cannot be undone.')) {
        try {
            // Clear all stored settings
            await messenger.storage.local.clear();
            
            // Reset form fields
            document.getElementById('settingsForm').reset();
            
            // Reset authentication method to default
            document.getElementById('authMethod').value = 'password';
            toggleAuthMethod();
            
            // Hide test result
            document.getElementById('testResult').style.display = 'none';
            
            showStatusMessage('Settings reset to defaults', 'success');
            console.log('Settings reset successfully');
            
        } catch (error) {
            console.error('Error resetting settings:', error);
            showStatusMessage(`Error resetting settings: ${error.message}`, 'error');
        }
    }
}

function showStatusMessage(message, type) {
    const statusElement = document.getElementById('statusMessage');
    statusElement.textContent = message;
    statusElement.className = `status-message ${type}`;
    statusElement.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        statusElement.style.display = 'none';
    }, 5000);
}

function showAboutModal() {
    document.getElementById('aboutModal').style.display = 'flex';
}

function hideAboutModal() {
    document.getElementById('aboutModal').style.display = 'none';
}

// Handle escape key to close modal
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        hideAboutModal();
    }
});

// Auto-save settings when form fields change (debounced)
let saveTimeout;
function setupAutoSave() {
    const formInputs = document.querySelectorAll('#settingsForm input');
    
    formInputs.forEach(input => {
        input.addEventListener('input', () => {
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => {
                // Only auto-save if all required fields are filled
                const form = document.getElementById('settingsForm');
                if (form.checkValidity()) {
                    saveSettings({ preventDefault: () => {}, target: form });
                }
            }, 2000); // Save 2 seconds after user stops typing
        });
    });
}

// Initialize auto-save after page loads
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(setupAutoSave, 1000);
});