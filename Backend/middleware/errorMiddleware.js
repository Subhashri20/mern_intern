const errorHandler = (err, req, res, next) => {
    console.log(err.stack);
    res.status(500).json({
        msg:err.message||"Internal Server Error"
    });

}
module.exports = errorHandler;