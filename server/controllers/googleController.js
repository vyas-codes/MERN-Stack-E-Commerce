const axios = require('axios');
const jwt= require('jsonwebtoken');
const cookie=require('cookie-parser');
const User=require('../models/User');
const redirectToGoogle = (req,res) => {
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        response_type: 'code',
        scope: 'openid profile email',
        prompt:'consent'
    });
    const googleUrl =  `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    res.redirect(googleUrl);
};

const googleCallback = async (req, res) => {
    try {
        const clientUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173';

        const { code } = req.query;

        const tokenResponse = await axios.post(
            'https://oauth2.googleapis.com/token',
            {
                code,
                client_id: process.env.GOOGLE_CLIENT_ID,
                client_secret: process.env.GOOGLE_CLIENT_SECRET,
                redirect_uri: process.env.GOOGLE_REDIRECT_URI,
                grant_type: 'authorization_code'
            }
        );

        const googleAccessToken =
            tokenResponse.data.access_token;

        const profileResponse = await axios.get(
            'https://www.googleapis.com/oauth2/v2/userinfo',
            {
                headers: {
                    Authorization: `Bearer ${googleAccessToken}`
                }
            }
        );

        const googleUser = profileResponse.data;

        const {
            id: googleId,
            email,
            name
        } = googleUser;

        let user = await User.findOne({ email });

        if (!user) {

            user = await User.create({
                name,
                email,
                googleId,
                password: null
            });

        }

        if (!user.googleId) {

            user.googleId = googleId;

            await user.save();

        }

        const accessToken = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_ACCESS_SECRET,
            {
                expiresIn: '15m'
            }
        );

        const refreshToken = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_REFRESH_SECRET,
            {
                expiresIn: '7d'
            }
        );

        res.cookie(
            'refreshToken',
            refreshToken,
            {
                httpOnly: true,
                secure: false,
                sameSite: 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000
            }
        );

        return res.redirect(`${clientUrl}/?accessToken=${encodeURIComponent(accessToken)}`);

    } catch (err) {

        console.error(err);

        const clientUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173';

        return res.redirect(`${clientUrl}/?oauthError=google`);

    }
};
/*const googleCallback = (req,res)=>{
    console.log(req.query);

    res.json({query:req.query});
};*/
module.exports={redirectToGoogle,googleCallback};
