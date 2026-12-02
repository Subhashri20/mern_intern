const User=require('../models/User')
const bcrypt=require('bcryptjs')
const jwt=require('jsonwebtoken')

const register=async(req,res)=>{
    try {
        const {name,email,password}=req.body
        const existingUser = await User.findOne({email}) 
        if(existingUser){
            return res.status(400).json({msg:"email already exist"})
        }
        const hashedPassword =await bcrypt.hash(password,10)
        const user=await User.create({
            name,
            email,
            password:hashedPassword
        })
        res.status(201).json({
            msg:"User registered successfully",
            user
        })
    } catch (error) {
        res.status(500).json({msg:"registeration failed",error})
    }
}

const login=async(req,res)=>{
    try {
        const {email,password}=req.body
        const user=await User.findOne({email})
        if(!user){
            return res.status(400).json({msg:"email not registered"})
        }
        const isMatch=await bcrypt.compare(password,user.password)
        if(!isMatch){
            return res.status(400).json({msg:"Password wrong"})
        }
        const token = jwt.sign(
          {
            id: user._id.toString(),
            role: user.role,
          },
          process.env.JWT_SECRET,
          {
            expiresIn:"1d"
          }
        )
        res.cookie("token",token,{
            httpOnly:true,
            sameSite:"lax",
        })
        res.status(200).json({
            jwtToken:token,
            msg:"Login Successful",
            user:{
                id:user._id,
                name:user.name,
                email:user.email,
                role:user.role
            }
        })
        
    } catch (error) {
        res.status(500).json({ msg: 'registeration failed', error })
    }
}
module.exports={register,login}