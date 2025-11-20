const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public')); // Serve your frontend files

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10 // limit each IP to 10 requests per windowMs
});
app.use('/api/', limiter);

// Email transporter configuration
const createTransporter = () => {
    return nodemailer.createTransporter({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_APP_PASSWORD
        }
    });
};

// Validate email format
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Contact form endpoint
app.post('/api/contact', async (req, res) => {
    try {
        const { name, email, phone, interest, message } = req.body;
        
        // Validation
        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, and message are required'
            });
        }
        
        if (!isValidEmail(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email format'
            });
        }
        
        if (message.length > 1000) {
            return res.status(400).json({
                success: false,
                message: 'Message too long (max 1000 characters)'
            });
        }
        
        // Create email content
        const emailContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #5D5CDE 0%, #8B7ED8 100%); padding: 20px; color: white; text-align: center;">
                    <h1>YNS Family</h1>
                    <h2>New Contact Form Submission</h2>
                </div>
                
                <div style="padding: 20px; background: #f9f9f9;">
                    <h3 style="color: #5D5CDE; border-bottom: 2px solid #5D5CDE; padding-bottom: 10px;">Contact Details</h3>
                    <p><strong>Name:</strong> ${name}</p>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
                    <p><strong>Interest:</strong> ${interest || 'Not specified'}</p>
                    
                    <h3 style="color: #5D5CDE; border-bottom: 2px solid #5D5CDE; padding-bottom: 10px; margin-top: 30px;">Message</h3>
                    <div style="background: white; padding: 15px; border-left: 4px solid #5D5CDE; margin: 10px 0;">
                        ${message.replace(/\n/g, '<br>')}
                    </div>
                    
                    <div style="margin-top: 30px; text-align: center; color: #666;">
                        <p>Sent from YNS Family website contact form</p>
                        <p>Timestamp: ${new Date().toLocaleString()}</p>
                    </div>
                </div>
            </div>
        `;
        
        const transporter = createTransporter();
        
        // Email options
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: 'sturdyhouse254@gmail.com',
            replyTo: email,
            subject: `New Contact: ${name} - YNS Family`,
            html: emailContent
        };
        
        // Send email
        await transporter.sendMail(mailOptions);
        
        // Log successful submission (optional)
        console.log(`Contact form submission from ${email} at ${new Date().toISOString()}`);
        
        res.json({
            success: true,
            message: 'Message sent successfully'
        });
        
    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send message. Please try again later.'
        });
    }
});

// Registration endpoint (for future use)
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, phone, password, danceInterest, experience } = req.body;
        
        // Validation
        if (!name || !email || !phone || !password || !danceInterest || !experience) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }
        
        // For now, just send an email notification
        const emailContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #5D5CDE 0%, #8B7ED8 100%); padding: 20px; color: white; text-align: center;">
                    <h1>YNS Family</h1>
                    <h2>New Member Registration</h2>
                </div>
                
                <div style="padding: 20px; background: #f9f9f9;">
                    <h3 style="color: #5D5CDE;">New Member Details</h3>
                    <p><strong>Name:</strong> ${name}</p>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Phone:</strong> ${phone}</p>
                    <p><strong>Dance Interest:</strong> ${danceInterest}</p>
                    <p><strong>Experience Level:</strong> ${experience}</p>
                    <p><strong>Registration Time:</strong> ${new Date().toLocaleString()}</p>
                </div>
            </div>
        `;
        
        const transporter = createTransporter();
        
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: 'sturdyhouse254@gmail.com',
            subject: `New Member Registration: ${name} - YNS Family`,
            html: emailContent
        });
        
        res.json({
            success: true,
            message: 'Registration submitted successfully'
        });
        
    } catch (error) {
        console.error('Error processing registration:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed. Please try again.'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`YNS Family backend server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});