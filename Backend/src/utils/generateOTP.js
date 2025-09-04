// Generate a numeric OTP of given length
export const generateOTP = (length = 6) => {
  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += Math.floor(Math.random() * 10); // generates a digit 0-9
  }
  return otp;
};

