const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookie=require('cookie-parser');
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: 'User already exists',
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
        });

        res.status(201).json({
            message: 'User registration successful',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        res.status(500).json({
            message: 'Some error occurred',
            error: err.message,
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (!existingUser) {
            return res.status(404).json({
                message: 'User not found',
            });
        }
        //console.log('User found');
        const isMatch = await bcrypt.compare(
            password,
            existingUser.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: 'Incorrect password',
            });
        }
        //console.log('User verified');
        const accessToken = jwt.sign(
            {
                id: existingUser._id,
                role: existingUser.role,
            },
            process.env.JWT_ACCESS_SECRET,
            {
                expiresIn: '15m',
            }
        );
        //console.log(accessToken);
        const refreshToken = jwt.sign(
            {
                id: existingUser._id,
                role: existingUser.role
            },
            process.env.JWT_REFRESH_SECRET,
            {
                expiresIn:'7d'
            }
        );
        //console.log(refreshToken);
        res.cookie(
                'refreshToken',
                refreshToken,
                {
                    httpOnly:true,//js cannot access the cookies, as blocked by the browser
                
                    secure:false,//if true, browser sends this to encrypted connections only 
                    //we use false here because http://localhost:5000 is un-encrypted
                    sameSite:'lax',
                    /*lax: same site requests, frontend calls the apis, third party links:alr logged in
                    and you access the application through some link on say twitter, cookiw travels to 
                    the application, third party hidden requests: if a website silently tries to make a 
                    post req, sameSite:lax tells the user to block that cookie*/
                    maxAge:7*24*60*60*1000,
                }
        );
        console.log(cookie);
        res.status(200).json({
            message: 'Login successful',
            
            accessToken,
        });
    } catch (err) {
        res.status(500).json({
            message: 'Something went wrong',
            error: err.message,
        });
    }
};
const refreshAccessToken = async(req, res) => {
    try {
        console.log(req.cookies);
        const refreshToken = req.cookies.refreshToken;
        
        if (!refreshToken) {
            return res.status(401).json({
                message: 'No refresh token found'
            });
        }

        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );

        const accessToken = jwt.sign(
            {
                id: decoded.id,
                role: decoded.role
            },
            process.env.JWT_ACCESS_SECRET,
            {
                expiresIn: '15m'
            }
        );

        return res.status(200).json({
            accessToken
        });

    } catch (err) {

        return res.status(401).json({
            message: 'Invalid or expired refresh token'
        });
    }
};
const logOut = (req, res) => {

    res.clearCookie('refreshToken');

    return res.status(200).json({
        message: 'Logged out successfully'
    });
};
module.exports = {
    registerUser,
    login,
    refreshAccessToken,
    logOut
}