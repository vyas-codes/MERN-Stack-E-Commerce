
const validateRequest = (schema) => {
    console.log('Validation middleware hit');
    return (req,res,next) => {
        const {error,value}=schema.validate(req.body,{
            abortEarly:false,
            stripUnknown:true
        });
        if(error){
            const extractedError={};
            error.details.forEach((detail)=> {
                const key=detail.path.join('.');
                extractedError[key]=detail.message.replace(/"/g,'');
            })
            return res.status(400).json({
                success:false,
                errors: extractedError,
                message:'Validation failed'
            });
        }
        req.body=value;
        next();
    }
}
module.exports= {validateRequest};