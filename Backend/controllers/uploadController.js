const cloudinary = require('../config/cloudinary')

const uploadCloudinary = async (req, res, next) => {
  try {
    console.log('1. Controller started')

    if (!req.file) {
      return res.status(400).json({
        msg: 'Please select file',
      })
    }

    console.log('2. File received:', req.file.originalname)
    console.log('3. Buffer size:', req.file.buffer.length)

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'task-management',
        },
        (error, result) => {
          console.log('4. Cloudinary callback executed')

          if (error) {
            console.log('Cloudinary error:', error)
            return reject(error)
          }

          resolve(result)
        },
      )

      console.log('5. Sending buffer to Cloudinary')

      stream.end(req.file.buffer)
    })

    console.log('6. Upload completed')

    res.status(200).json({
      msg: 'File uploaded successfully',
      imageUrl: result.secure_url,
      publicId: result.public_id,
    })
  } catch (error) {
    console.log('Upload failed:', error)
    next(error)
  }
}

module.exports = { uploadCloudinary }
