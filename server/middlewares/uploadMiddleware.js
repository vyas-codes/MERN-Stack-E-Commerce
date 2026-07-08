const multer = require('multer');
const path = require('path');
//configuring where the uploads are stored, other details of the file
const storage = multer.diskStorage({
    destination : (req,file,cb) => {
        cb(null,"uploads/");
    },
    filename: (req,file,cb) => {
        const uniqueName = Date.now()+"-"+Math.round(Math.random()*1e9)+
        path.extname(file.originalname);
        cb(null,uniqueName);
    },

    
});
/*multer can be used for anything,image pdf: it is just used to parse multi-part/form data.
mimetype function checks for if the accepted document is of correct format,*/
const fileFilter = (req,file,cb) => {
    if(file.mimetype.startsWith("image/")){
        cb(null,true);
    }
    else{
        cb(new Error("Only image files are allowed"),false);
    }
};
//a url is then stored in mongodb document of the product which refers to file stored locally
//on the cloud
const upload= multer({
    storage,
    fileFilter,
    limits:{
        fileSize:5*1024*1024,
    }
});
module.exports=upload;