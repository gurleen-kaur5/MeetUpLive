import mongoose, { Schema } from "mongoose";


const userSchema = new Schema(
    {
        name : {type: String , required:true},
        username : {type: String , required:true, unique:true},
        email: { 
                    type: String, 
                    required: true, 
                    unique: true, // so no duplicate emails
                    match: [/.+\@.+\..+/, "Please enter a valid email address"] // basic regex validation
        },
        password : {type: String , required:true},
        token : {type: String}
    }
)

const  User = mongoose.model("User", userSchema);
export { User };
