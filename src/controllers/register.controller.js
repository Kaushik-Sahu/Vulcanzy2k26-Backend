const express = require('express');
const Visitor = require('../models/visitor.model')

// dummy data

// {
//   "user": "65c8f0b9d9a7a45c1e123456",

//   "personal": {
//     "fullName": "Nikhil Sivakumar",
//     "gender": "M",
//     "dob": "2004-06-15",
//     "mobile": "9876543210",
//     "adhaarUrl": "https://dummy-bucket.s3.amazonaws.com/adhaar/rohan-kumar.png"
//   },

//   "college": {
//     "name": "NIT Andhra Pradesh",
//     "state": "Andhra Pradesh",
//     "district": "West Godavari",
//     "department": "Electrical and Electronics Engineering",
//     "yearOfStudy": 2,
//     "idCardUrl": "https://dummy-bucket.s3.amazonaws.com/idcards/rohan-kumar.png"
//   },

//    "selection": {
//     "dayPass": {
//       "is13March": { "applied": true, "confirmed": false },
//       "is14March": { "applied": false, "confirmed": false }
//     },
//     "accommodation": {
//       "required": true,
//       "is12March": { "applied": true, "confirmed": false },
//       "is13March": { "applied": true, "confirmed": false },
//       "is14March": { "applied": true, "confirmed": false }
//     }
//   }
// }

const register = async (req, res) => {
    try {
    const registrationData = req.body;

    const result = await Visitor.create(registrationData);

    res.status(201).json({ data: result });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = register;