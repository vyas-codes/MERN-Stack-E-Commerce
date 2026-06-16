const User=require('../models/User');
const getAllUsers =async (req,res) => {
    console.log('API is successfully hit');
    const users= await User.find({}).select('-password').limit(20);
    return res.status(200).json({
        users
    });
};
const getUser= async(req,res) => {
    try{
        const user=await User.findById(req.params.id).select('-password');  
        if(!user){
            return res.status(404).json({
                message:'User not found'
            });
        }
        res.status(200).json({
            user,
        });
    }catch(err){
        res.status(500).json({
            message:'Some error occured'
        });
    }
}
const updateRole = async (req, res) => {
    try {
        const { role } = req.body; // Frontend sends ONLY: { "role": "admin" }

        // 1. Validation: Ensure a valid role was provided
        const validRoles = ['admin', 'seller', 'user'];
        if (!role || !validRoles.includes(role)) {
            return res.status(400).json({
                message: 'Please provide a valid role (admin, seller, or user)'
            });
        }

        // 2. Perform the PATCH update
        // { new: true } returns the updated document instead of the old one
        // .select('-password') ensures we don't return the password hash back to the frontend
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id, 
            { role }, 
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            message: 'Role updated successfully using PATCH',
            user: updatedUser
        });

    } catch (err) {
        console.error("Error patching user role:", err.message);
        return res.status(500).json({
            message: 'Some error occurred'
        });
    }
}
module.exports={
    getAllUsers,
    getUser,
    updateRole,
};