// Odoo API integration module
class OdooAPI {
  constructor(config) {
    this.url = config.url.replace(/\/$/, ''); // Remove trailing slash
    this.database = config.database;
    this.username = config.username;
    this.password = config.password;
    this.apiKey = config.apiKey;
    this.authMethod = config.authMethod || 'password'; // 'password' or 'api_key'
    this.uid = null;
    this.sessionId = null;
  }

  // Authenticate with Odoo
  async authenticate() {
    try {
      if (this.authMethod === 'api_key') {
        return await this.authenticateWithApiKey();
      } else {
        return await this.authenticateWithPassword();
      }
    } catch (error) {
      console.error('Odoo authentication error:', error);
      throw error;
    }
  }

  // Authenticate using username/password
  async authenticateWithPassword() {
    try {
      const response = await fetch(`${this.url}/web/session/authenticate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'call',
          params: {
            db: this.database,
            login: this.username,
            password: this.password
          },
          id: Math.floor(Math.random() * 1000000)
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.error) {
        console.error('Password authentication error:', data.error);
        throw new Error(`Authentication failed: ${data.error.data?.message || data.error.message}`);
      }

      if (data.result && data.result.uid) {
        this.uid = data.result.uid;
        this.sessionId = data.result.session_id;
        console.log('Successfully authenticated with Odoo using password, UID:', this.uid);
        return true;
      } else {
        throw new Error('Authentication failed: Invalid credentials or database');
      }
    } catch (error) {
      console.error('Password authentication error:', error);
      throw error;
    }
  }

  // Authenticate using API key
  async authenticateWithApiKey() {
    try {
      // Use the official XML-RPC common service for API key authentication
      const authResponse = await fetch(`${this.url}/xmlrpc/2/common`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml',
        },
        body: `<?xml version="1.0"?>
<methodCall>
  <methodName>authenticate</methodName>
  <params>
    <param><value><string>${this.database}</string></value></param>
    <param><value><string>${this.username}</string></value></param>
    <param><value><string>${this.apiKey}</string></value></param>
    <param><value><struct></struct></value></param>
  </params>
</methodCall>`
      });

      if (!authResponse.ok) {
        console.log('XML-RPC authentication failed, trying JSON-RPC fallback...');
        return await this.authenticateWithApiKeyJsonRpc();
      }

      const authText = await authResponse.text();
      console.log('XML-RPC auth response:', authText);
      
      // Parse XML response to get UID
      const uidMatch = authText.match(/<value><i4>(\d+)<\/i4><\/value>/);
      if (uidMatch && parseInt(uidMatch[1]) > 0) {
        this.uid = parseInt(uidMatch[1]);
        console.log('Successfully authenticated with Odoo using API key (XML-RPC), UID:', this.uid);
        return true;
      } else {
        console.log('XML-RPC authentication failed, trying JSON-RPC fallback...');
        return await this.authenticateWithApiKeyJsonRpc();
      }
    } catch (error) {
      console.error('XML-RPC API Key authentication error:', error);
      console.log('Trying JSON-RPC fallback...');
      return await this.authenticateWithApiKeyJsonRpc();
    }
  }

  // Fallback JSON-RPC API key authentication
  async authenticateWithApiKeyJsonRpc() {
    try {
      // Try using JSON-RPC with proper API key format
      const response = await fetch(`${this.url}/jsonrpc`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'call',
          params: {
            service: 'common',
            method: 'authenticate',
            args: [this.database, this.username, this.apiKey, {}]
          },
          id: Math.floor(Math.random() * 1000000)
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.error) {
        console.error('JSON-RPC API Key authentication error:', data.error);
        throw new Error(`API Key authentication failed: ${data.error.data?.message || data.error.message || 'Invalid API key or access denied'}`);
      }

      if (data.result && typeof data.result === 'number' && data.result > 0) {
        this.uid = data.result;
        console.log('Successfully authenticated with Odoo using API key (JSON-RPC), UID:', this.uid);
        return true;
      } else {
        throw new Error('API Key authentication failed: Invalid API key or user not found');
      }
    } catch (error) {
      console.error('JSON-RPC API Key authentication error:', error);
      throw error;
    }
  }

  // Make authenticated API call
  async apiCall(model, method, args = [], kwargs = {}) {
    if (!this.uid) {
      await this.authenticate();
    }

    try {
      if (this.authMethod === 'api_key') {
        return await this.apiCallWithApiKey(model, method, args, kwargs);
      } else {
        return await this.apiCallWithPassword(model, method, args, kwargs);
      }
    } catch (error) {
      console.error('Odoo API call error:', error);
      throw error;
    }
  }

  // API call using XML-RPC for API key authentication
  async apiCallWithApiKey(model, method, args = [], kwargs = {}) {
    try {
      console.log(`Making XML-RPC API call: ${model}.${method}`, { args, kwargs });
      
      // Use XML-RPC object service for API key calls
      const xmlBody = `<?xml version="1.0"?>
<methodCall>
  <methodName>execute_kw</methodName>
  <params>
    <param><value><string>${this.database}</string></value></param>
    <param><value><i4>${this.uid}</i4></value></param>
    <param><value><string>${this.apiKey}</string></value></param>
    <param><value><string>${model}</string></value></param>
    <param><value><string>${method}</string></value></param>
    <param><value><array><data>${this.convertArgsToXml(args)}</data></array></value></param>
    <param><value><struct>${this.convertKwargsToXml(kwargs)}</struct></value></param>
  </params>
</methodCall>`;

      console.log('XML request body:', xmlBody);

      const response = await fetch(`${this.url}/xmlrpc/2/object`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml',
        },
        body: xmlBody
      });

      if (!response.ok) {
        console.log('XML-RPC call failed, trying JSON-RPC fallback...');
        return await this.apiCallWithApiKeyJsonRpc(model, method, args, kwargs);
      }

      const responseText = await response.text();
      console.log('XML-RPC response:', responseText.substring(0, 1000) + '...');
      
      // Parse XML response
      if (responseText.includes('<fault>')) {
        const errorMatch = responseText.match(/<string>([^<]+)<\/string>/);
        const errorMessage = errorMatch ? errorMatch[1] : 'Unknown XML-RPC error';
        throw new Error(`API call failed: ${errorMessage}`);
      }
      
      const result = this.parseXmlRpcResponse(responseText);
      console.log('Parsed XML-RPC result:', result);
      return result;
      
    } catch (error) {
      console.error('XML-RPC API call error:', error);
      console.log('Trying JSON-RPC fallback...');
      return await this.apiCallWithApiKeyJsonRpc(model, method, args, kwargs);
    }
  }

  // Fallback JSON-RPC API call for API key
  async apiCallWithApiKeyJsonRpc(model, method, args = [], kwargs = {}) {
    console.log(`🚀 Making JSON-RPC API call: ${model}.${method}`);
    console.log('🚀 Args:', JSON.stringify(args, null, 2));
    console.log('🚀 Kwargs:', JSON.stringify(kwargs, null, 2));
    
    const requestBody = {
      jsonrpc: '2.0',
      method: 'call',
      params: {
        service: 'object',
        method: 'execute_kw',
        args: [this.database, this.uid, this.apiKey, model, method, args, kwargs]
      },
      id: Math.floor(Math.random() * 1000000)
    };

    console.log('🚀 JSON-RPC request body:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${this.url}/jsonrpc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('🚀 JSON-RPC response:', JSON.stringify(data, null, 2));
    
    if (data.error) {
      console.error('🚀 JSON-RPC API call error:', data.error);
      
      // Provide more specific error information
      let errorMessage = data.error.message || 'Unknown error';
      if (data.error.data && data.error.data.message) {
        errorMessage = data.error.data.message;
      }
      if (data.error.data && data.error.data.debug) {
        console.error('🚀 Error debug info:', data.error.data.debug);
      }
      
      // For API key auth, if authentication fails, try to re-authenticate
      if (data.error.code === 100 || errorMessage.includes('session') || errorMessage.includes('expired') || errorMessage.includes('denied')) {
        console.log('🚀 API key session expired, re-authenticating...');
        this.uid = null;
        await this.authenticate();
        return this.apiCallWithApiKeyJsonRpc(model, method, args, kwargs);
      }
      
      throw new Error(`API call failed: ${errorMessage}`);
    }

    console.log('🚀 JSON-RPC result:', JSON.stringify(data.result, null, 2));
    return data.result;
  }

  // API call using session for password authentication
  async apiCallWithPassword(model, method, args = [], kwargs = {}) {
    const headers = {
      'Content-Type': 'application/json',
    };

    const requestBody = {
      jsonrpc: '2.0',
      method: 'call',
      params: {
        model: model,
        method: method,
        args: args,
        kwargs: kwargs
      },
      id: Math.floor(Math.random() * 1000000)
    };

    const response = await fetch(`${this.url}/web/dataset/call_kw`, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.error) {
      console.error('Password API call error:', data.error);
      
      // If session expired (for password auth), try to re-authenticate
      if (data.error.code === 100) {
        console.log('Session expired, re-authenticating...');
        this.uid = null;
        this.sessionId = null;
        await this.authenticate();
        return this.apiCallWithPassword(model, method, args, kwargs);
      }
      
      throw new Error(`API call failed: ${data.error.data?.message || data.error.message}`);
    }

    return data.result;
  }

  // Helper method to convert arguments to XML
  convertArgsToXml(args) {
    if (!args || args.length === 0) return '';
    
    return args.map(arg => {
      if (Array.isArray(arg)) {
        // Handle nested arrays (like search domains)
        const arrayContent = arg.map(item => {
          if (Array.isArray(item)) {
            // For search domains like [['email', '=', 'test@example.com']]
            return `<value><array><data>${this.convertArgsToXml(item)}</data></array></value>`;
          } else if (typeof item === 'string') {
            return `<value><string>${this.escapeXml(item)}</string></value>`;
          } else if (typeof item === 'number') {
            return `<value><i4>${item}</i4></value>`;
          } else if (typeof item === 'boolean') {
            return `<value><boolean>${item ? '1' : '0'}</boolean></value>`;
          } else if (typeof item === 'object' && item !== null) {
            // Handle objects by converting to struct
            return `<value><struct>${this.convertKwargsToXml(item)}</struct></value>`;
          } else {
            return `<value><string>${this.escapeXml(String(item))}</string></value>`;
          }
        }).join('');
        return `<value><array><data>${arrayContent}</data></array></value>`;
      } else if (typeof arg === 'string') {
        return `<value><string>${this.escapeXml(arg)}</string></value>`;
      } else if (typeof arg === 'number') {
        return `<value><i4>${arg}</i4></value>`;
      } else if (typeof arg === 'boolean') {
        return `<value><boolean>${arg ? '1' : '0'}</boolean></value>`;
      } else if (typeof arg === 'object' && arg !== null) {
        // Handle objects by converting to struct
        return `<value><struct>${this.convertKwargsToXml(arg)}</struct></value>`;
      } else {
        return `<value><string>${this.escapeXml(String(arg))}</string></value>`;
      }
    }).join('');
  }

  // Helper method to escape XML special characters
  escapeXml(text) {
    if (typeof text !== 'string') return text;
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Helper method to convert kwargs to XML
  convertKwargsToXml(kwargs) {
    if (!kwargs || Object.keys(kwargs).length === 0) return '';
    
    return Object.entries(kwargs).map(([key, value]) => {
      let valueXml;
      if (Array.isArray(value)) {
        valueXml = `<array><data>${this.convertArgsToXml(value)}</data></array>`;
      } else if (typeof value === 'string') {
        valueXml = `<string>${this.escapeXml(value)}</string>`;
      } else if (typeof value === 'number') {
        valueXml = `<i4>${value}</i4>`;
      } else if (typeof value === 'boolean') {
        valueXml = `<boolean>${value ? '1' : '0'}</boolean>`;
      } else if (typeof value === 'object' && value !== null) {
        valueXml = `<struct>${this.convertKwargsToXml(value)}</struct>`;
      } else {
        valueXml = `<string>${this.escapeXml(String(value))}</string>`;
      }
      return `<member><name>${this.escapeXml(key)}</name><value>${valueXml}</value></member>`;
    }).join('');
  }

  // Helper method to parse XML-RPC response (enhanced implementation)
  parseXmlRpcResponse(xml) {
    try {
      console.log('Parsing XML response:', xml.substring(0, 500) + '...');
      
      // Handle fault responses
      if (xml.includes('<fault>')) {
        const errorMatch = xml.match(/<string>([^<]+)<\/string>/);
        const errorMessage = errorMatch ? errorMatch[1] : 'Unknown XML-RPC error';
        throw new Error(`XML-RPC fault: ${errorMessage}`);
      }

      // Handle array of structs (like user data)
      if (xml.includes('<array>') && xml.includes('<struct>')) {
        return this.parseXmlStructArray(xml);
      }

      // Handle single struct
      if (xml.includes('<struct>')) {
        return this.parseXmlStruct(xml);
      }

      // Handle array of simple values
      if (xml.includes('<array>')) {
        const arrayMatch = xml.match(/<array><data>(.*?)<\/data><\/array>/s);
        if (arrayMatch) {
          const values = [];
          const valueMatches = arrayMatch[1].match(/<value>.*?<\/value>/g);
          if (valueMatches) {
            for (const valueMatch of valueMatches) {
              values.push(this.parseXmlValue(valueMatch));
            }
          }
          return values;
        }
      }

      // Handle single value
      const valueMatch = xml.match(/<value>(.*?)<\/value>/s);
      if (valueMatch) {
        return this.parseXmlValue(valueMatch[0]);
      }

      // Default return
      console.warn('Could not parse XML response, returning null');
      return null;
    } catch (error) {
      console.error('Error parsing XML-RPC response:', error);
      throw error;
    }
  }

  // Parse XML struct array (for user data, partner data, etc.)
  parseXmlStructArray(xml) {
    const results = [];
    const structMatches = xml.match(/<struct>.*?<\/struct>/gs);
    
    if (structMatches) {
      for (const structMatch of structMatches) {
        results.push(this.parseXmlStruct(structMatch));
      }
    }
    
    return results;
  }

  // Parse XML struct (object with key-value pairs)
  parseXmlStruct(xml) {
    const result = {};
    const memberMatches = xml.match(/<member>.*?<\/member>/gs);
    
    if (memberMatches) {
      for (const memberMatch of memberMatches) {
        const nameMatch = memberMatch.match(/<name>([^<]+)<\/name>/);
        const valueMatch = memberMatch.match(/<value>(.*?)<\/value>/s);
        
        if (nameMatch && valueMatch) {
          const key = nameMatch[1];
          const value = this.parseXmlValue(valueMatch[0]);
          result[key] = value;
        }
      }
    }
    
    return result;
  }

  // Parse individual XML value
  parseXmlValue(valueXml) {
    // Integer
    const intMatch = valueXml.match(/<i4>(\d+)<\/i4>/);
    if (intMatch) {
      return parseInt(intMatch[1]);
    }

    // String
    const stringMatch = valueXml.match(/<string>(.*?)<\/string>/s);
    if (stringMatch) {
      return stringMatch[1];
    }

    // Boolean
    const boolMatch = valueXml.match(/<boolean>([01])<\/boolean>/);
    if (boolMatch) {
      return boolMatch[1] === '1';
    }

    // Array
    if (valueXml.includes('<array>')) {
      const arrayMatch = valueXml.match(/<array><data>(.*?)<\/data><\/array>/s);
      if (arrayMatch) {
        const values = [];
        const nestedValues = arrayMatch[1].match(/<value>.*?<\/value>/gs);
        if (nestedValues) {
          for (const nestedValue of nestedValues) {
            values.push(this.parseXmlValue(nestedValue));
          }
        }
        return values;
      }
    }

    // Struct
    if (valueXml.includes('<struct>')) {
      return this.parseXmlStruct(valueXml);
    }

    // Default - try to extract any text content
    const textMatch = valueXml.match(/>([^<]+)</);
    if (textMatch) {
      return textMatch[1];
    }

    return null;
  }

  // Search for partner by email
  async searchPartnerByEmail(email) {
    try {
      console.log('🔍 Searching for partner with email:', email);
      console.log('🔍 Email type:', typeof email, 'Length:', email.length);
      
      // Validate email parameter
      if (!email || typeof email !== 'string') {
        throw new Error('Invalid email parameter');
      }
      
      // Clean up email (trim whitespace)
      const cleanEmail = email.trim();
      console.log('🔍 Cleaned email:', cleanEmail);
      
      // Search for partner with matching email - exact match first
      console.log('🔍 Making search API call with domain:', [['email', '=', cleanEmail]]);
      const partnerIds = await this.apiCall('res.partner', 'search', [
        [['email', '=', cleanEmail]]
      ]);

      console.log('🔍 Search returned partner IDs:', partnerIds);
      console.log('🔍 Partner IDs type:', typeof partnerIds, 'Length:', partnerIds ? partnerIds.length : 'null');

      if (!partnerIds || partnerIds.length === 0) {
        console.log('🔍 No exact match found, trying case-insensitive search...');
        
        // Try case-insensitive search
        const caseInsensitiveIds = await this.apiCall('res.partner', 'search', [
          [['email', 'ilike', cleanEmail]]
        ]);
        
        console.log('🔍 Case-insensitive search returned:', caseInsensitiveIds);
        
        if (!caseInsensitiveIds || caseInsensitiveIds.length === 0) {
          console.log('🔍 Still no results. Let me check what email addresses exist...');
          
          // Debug: Get some sample partners with emails to see the format
          try {
            const sampleIds = await this.apiCall('res.partner', 'search', [
              [['email', '!=', false]], // Partners that have email
              0, 5 // limit to 5
            ]);
            
            if (sampleIds && sampleIds.length > 0) {
              const samplePartners = await this.apiCall('res.partner', 'read', [
                sampleIds,
                ['id', 'name', 'email']
              ]);
              console.log('🔍 Sample partners with emails for comparison:', samplePartners);
            }
            
            // Also try a broader search for the domain part
            const emailParts = cleanEmail.split('@');
            if (emailParts.length === 2) {
              const domain = emailParts[1];
              console.log('🔍 Searching for any partners with domain:', domain);
              const domainIds = await this.apiCall('res.partner', 'search', [
                [['email', 'ilike', `@${domain}`]]
              ]);
              
              if (domainIds && domainIds.length > 0) {
                const domainPartners = await this.apiCall('res.partner', 'read', [
                  domainIds.slice(0, 3), // limit to first 3
                  ['id', 'name', 'email']
                ]);
                console.log(`🔍 Found ${domainIds.length} partners with domain ${domain}:`, domainPartners);
              }
            }
          } catch (debugError) {
            console.warn('🔍 Debug search failed:', debugError.message);
          }
          
          console.log('🔍 No partner found with email:', email);
          return null;
        } else {
          // Use case-insensitive results
          console.log('🔍 Found partner with case-insensitive search');
          const partners = await this.apiCall('res.partner', 'read', [
            caseInsensitiveIds,
            ['id', 'name', 'email', 'is_company', 'parent_id']
          ]);
          
          console.log('🔍 Case-insensitive search partners:', partners);
          
          if (partners && partners.length > 0) {
            const partner = partners[0];
            console.log('🔍 Found partner (case-insensitive):', partner);
            return partner;
          }
        }
      } else {
        // Get partner details for exact match
        console.log('🔍 Reading partner details for IDs:', partnerIds);
        
        try {
          // First try reading with minimal fields to check permissions
          console.log('🔍 Attempting to read basic partner info...');
          const basicPartners = await this.apiCall('res.partner', 'read', [
            partnerIds,
            ['id', 'name', 'email']
          ]);

          console.log('🔍 Basic read returned:', basicPartners);

          if (!basicPartners || basicPartners.length === 0) {
            console.warn('🔍 ⚠️  Permission issue: Found partner IDs but cannot read them');
            console.log('🔍 This suggests your user/API key lacks read permissions for partner records');
            
            // Try to get partner info using name_get method which often has fewer restrictions
            console.log('🔍 Trying alternative name_get method...');
            try {
              const nameResults = await this.apiCall('res.partner', 'name_get', [partnerIds]);
              console.log('🔍 name_get results:', nameResults);
              
              if (nameResults && nameResults.length > 0) {
                // Convert name_get format to our expected format
                const partner = {
                  id: nameResults[0][0],
                  name: nameResults[0][1],
                  email: cleanEmail, // We know this email matches
                  is_company: false,
                  parent_id: false
                };
                console.log('🔍 Found partner via name_get:', partner);
                return partner;
              }
            } catch (nameGetError) {
              console.warn('🔍 name_get also failed:', nameGetError.message);
            }
            
            // If we can't read the partner details, return a minimal partner object
            console.log('🔍 Creating minimal partner object from search results');
            return {
              id: parseInt(partnerIds[0]), // Convert string ID to number
              name: `Partner (ID: ${partnerIds[0]})`,
              email: cleanEmail,
              is_company: false,
              parent_id: false,
              _permissionLimited: true // Flag to indicate limited data
            };
          }

          // Try to read additional fields if basic read worked
          console.log('🔍 Basic read successful, attempting full read...');
          const partners = await this.apiCall('res.partner', 'read', [
            partnerIds,
            ['id', 'name', 'email', 'is_company', 'parent_id']
          ]);

          console.log('🔍 Full read returned partners:', partners);

          if (partners && partners.length > 0) {
            const partner = partners[0];
            console.log('🔍 Found partner (exact match):', partner);
            return partner;
          } else {
            // Fall back to basic info
            const partner = basicPartners[0];
            console.log('🔍 Using basic partner info:', partner);
            return partner;
          }
        } catch (readError) {
          console.error('🔍 Error reading partner details:', readError.message);
          console.log('🔍 This is likely a permissions issue - your user may not have read access to partner records');
          
          // Return a minimal partner object so the flow can continue
          return {
            id: parseInt(partnerIds[0]),
            name: `Partner (ID: ${partnerIds[0]})`,
            email: cleanEmail,
            is_company: false,
            parent_id: false,
            _permissionLimited: true,
            _error: readError.message
          };
        }
      }

      return null;
    } catch (error) {
      console.error('🔍 Error searching for partner:', error);
      throw error;
    }
  }

  // Post message to chatter
  async postToChatter(partnerId, message) {
    try {
      console.log('📝 Posting to chatter for partner ID:', partnerId);
      console.log('📝 Message preview:', message.substring(0, 100) + '...');
      
      // Create a message in the chatter with simplified data structure
      const messageData = {
        body: message,
        message_type: 'notification', // Changed from 'comment' to 'notification' (shows as note)
        model: 'res.partner',
        res_id: partnerId
        // Removed subtype_xmlid as it's not a valid field
      };

      console.log('📝 Creating message with data:', messageData);
      
      try {
        const result = await this.apiCall('mail.message', 'create', [messageData]);
        console.log('📝 ✅ Successfully posted to chatter, message ID:', result);
        return result;
      } catch (createError) {
        console.log('📝 Direct mail.message.create failed, trying alternative approach...');
        console.log('📝 Error was:', createError.message);
        
        // Alternative approach: Use mail.thread's message_post method
        try {
          console.log('📝 Trying message_post method on res.partner...');
          const postResult = await this.apiCall('res.partner', 'message_post', [
            [partnerId], // partner IDs
            {
              body: message,
              message_type: 'notification' // Changed to notification for notes
            }
          ]);
          console.log('📝 ✅ Successfully posted via message_post, result:', postResult);
          return postResult;
        } catch (postError) {
          console.log('📝 message_post also failed, trying simplified mail.message.create...');
          
          // Most minimal approach - just body, model, res_id
          const minimalMessageData = {
            body: message,
            model: 'res.partner',
            res_id: partnerId,
            message_type: 'notification' // Keep as notification
          };
          
          console.log('📝 Trying minimal message data:', minimalMessageData);
          const minimalResult = await this.apiCall('mail.message', 'create', [minimalMessageData]);
          console.log('📝 ✅ Successfully posted with minimal data, message ID:', minimalResult);
          return minimalResult;
        }
      }
    } catch (error) {
      console.error('📝 ❌ Error posting to chatter:', error);
      
      // Check if it's a permission error
      if (error.message.includes('permission') || error.message.includes('access') || error.message.includes('denied')) {
        console.error('📝 ⚠️  This appears to be a permission error. Your user may not have write access to partner chatter.');
        console.log('📝 💡 Possible solutions:');
        console.log('📝    1. Check if your user has "Partner Manager" or similar role');
        console.log('📝    2. Verify your API key has write permissions');
        console.log('📝    3. Contact your Odoo administrator to grant chatter write access');
      }
      
      throw error;
    }
  }

  // Test connection to Odoo
  async testConnection() {
    try {
      console.log('Starting connection test...');
      await this.authenticate();
      console.log('Authentication successful, UID:', this.uid);
      
      // Try to read current user info
      console.log('Attempting to read user information...');
      const userInfo = await this.apiCall('res.users', 'read', [
        [this.uid],
        ['name', 'login']
      ]);

      console.log('User info response:', userInfo);

      if (userInfo && userInfo.length > 0) {
        console.log('Connection test successful, user:', userInfo[0]);
        return {
          success: true,
          user: userInfo[0]
        };
      } else {
        console.error('User info is empty or invalid:', userInfo);
        throw new Error('Failed to retrieve user information - empty response');
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Search partners (for testing/debugging)
  async searchPartners(domain = [], limit = 10) {
    try {
      const partnerIds = await this.apiCall('res.partner', 'search', [
        domain,
        0, // offset
        limit, // limit
        'name' // order
      ]);

      if (partnerIds.length === 0) {
        return [];
      }

      const partners = await this.apiCall('res.partner', 'read', [
        partnerIds,
        ['id', 'name', 'email', 'is_company']
      ]);

      return partners;
    } catch (error) {
      console.error('Error searching partners:', error);
      throw error;
    }
  }

  // Debug helper: Find all partners with emails containing a specific string
  async debugFindPartnersByEmailPattern(pattern) {
    try {
      console.log('🔍 Debug: Searching for partners with email pattern:', pattern);
      
      // Search for partners with email containing the pattern
      const partnerIds = await this.apiCall('res.partner', 'search', [
        [['email', 'ilike', pattern]]
      ]);
      
      console.log('🔍 Debug: Found partner IDs:', partnerIds);
      
      if (partnerIds && partnerIds.length > 0) {
        const partners = await this.apiCall('res.partner', 'read', [
          partnerIds,
          ['id', 'name', 'email']
        ]);
        
        console.log('🔍 Debug: Partners found:', partners);
        return partners;
      }
      
      return [];
    } catch (error) {
      console.error('🔍 Debug search error:', error);
      throw error;
    }
  }

  // Debug helper: Get all partners with any email address
  async debugGetAllPartnersWithEmail(limit = 10) {
    try {
      console.log('🔍 Debug: Getting all partners with email addresses...');
      
      const partnerIds = await this.apiCall('res.partner', 'search', [
        [['email', '!=', false]],
        0, limit, 'name'
      ]);
      
      console.log('🔍 Debug: Partner IDs with emails:', partnerIds);
      
      if (partnerIds && partnerIds.length > 0) {
        const partners = await this.apiCall('res.partner', 'read', [
          partnerIds,
          ['id', 'name', 'email']
        ]);
        
        console.log('🔍 Debug: All partners with emails:', partners);
        return partners;
      }
      
      return [];
    } catch (error) {
      console.error('🔍 Debug get all partners error:', error);
      throw error;
    }
  }

  // Get partner chatter messages (for testing/debugging)
  async getPartnerMessages(partnerId, limit = 5) {
    try {
      const messageIds = await this.apiCall('mail.message', 'search', [
        [
          ['model', '=', 'res.partner'],
          ['res_id', '=', partnerId]
        ],
        0, // offset
        limit, // limit
        'date desc' // order by date descending
      ]);

      if (messageIds.length === 0) {
        return [];
      }

      const messages = await this.apiCall('mail.message', 'read', [
        messageIds,
        ['id', 'body', 'date', 'author_id', 'message_type']
      ]);

      return messages;
    } catch (error) {
      console.error('Error getting partner messages:', error);
      throw error;
    }
  }
}

// Export for use in background script
window.OdooAPI = OdooAPI;