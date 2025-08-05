
import type { Db } from '@/lib/types';

export const initialDbData: Db = {
  "icus": [
    {
      "id": "1",
      "name": "General ICU",
      "peekPassword": "P",
      "editPassword": "E",
      "supervisorPassword": "S",
      "units": "mg/dL",
      "halls": [
        {
          "id": "h1",
          "name": "Hall A",
          "beds": [
            {
              "id": "b1",
              "name": "1",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false,
              "patientId": "p1"
            },
            {
              "id": "b2",
              "name": "2",
              "status": "CPR",
              "isBooked": false,
              "isUnavailable": false,
              "patientId": "p2"
            },
            {
              "id": "b3",
              "name": "3",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        },
        {
          "id": "h2",
          "name": "Hall B",
          "beds": [
            {
              "id": "b4",
              "name": "1",
              "status": null,
              "isBooked": false,
              "isUnavailable": false,
              "patientId": "p3"
            },
            {
              "id": "b5",
              "name": "2",
              "status": null,
              "isBooked": true,
              "isUnavailable": false
            }
          ]
        }
      ]
    },
    {
      "id": "2",
      "name": "Cardiac ICU",
      "peekPassword": "P",
      "editPassword": "E",
      "supervisorPassword": "S",
      "units": "mg/dL",
      "halls": [
        {
          "id": "h3",
          "name": "Heart Hall",
          "beds": [
            {
              "id": "b6",
              "name": "1",
              "status": null,
              "isBooked": false,
              "isUnavailable": false,
              "patientId": "p4"
            },
            {
              "id": "b7",
              "name": "2",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        }
      ]
    }
  ],
  "patients": [
    {
      "id": "p1",
      "name": "John Doe",
      "age": 65,
      "admissionDate": "2024-07-20T10:00:00Z",
      "lastUpdated": "2024-07-20T10:00:00Z",
      "gender": "Male",
      "vasopressors": "Norepinephrine",
      "anticoagulant": "",
      "isolationRequired": true,
      "canBeTransferred": false,
      "feeding": "NG Tube",
      "sofaScore": 12,
      "apacheScore": 28,
      "diagnosis": "Pneumonia",
      "criticalValues": "",
      "icuFellow": "",
      "oxygenationType": ["Nasal Canula"],
      "plan": "",
      "history": "",
      "labs": {}
    },
    {
      "id": "p2",
      "name": "Jane Smith",
      "age": 48,
      "admissionDate": "2024-07-10T15:30:00Z",
      "lastUpdated": "2024-07-24T10:00:00Z",
      "gender": "Female",
      "oxygenationType": [
        "Ventilator"
      ],
      "canBeTransferred": true,
      "feeding": "IV",
      "sofaScore": 8,
      "apacheScore": 22,
      "diagnosis": "Sepsis",
      "intubationDate": "2024-07-11T00:00:00Z",
      "vasopressors": "",
      "anticoagulant": "",
      "isolationRequired": false,
      "criticalValues": "",
      "icuFellow": "",
      "plan": "",
      "history": "",
      "labs": {}
    },
    {
      "id": "p3",
      "name": "Peter Jones",
      "age": 72,
      "admissionDate": "2024-07-21T08:00:00Z",
      "lastUpdated": "2024-07-21T08:00:00Z",
      "gender": "Male",
      "feeding": "Oral",
      "sofaScore": 5,
      "apacheScore": 18,
      "diagnosis": "Myocardial Infarction",
      "vasopressors": "",
      "anticoagulant": "",
      "isolationRequired": false,
      "canBeTransferred": false,
      "oxygenationType": ["Room Air"],
      "criticalValues": "",
      "icuFellow": "",
      "plan": "",
      "history": "",
      "labs": {}
    },
    {
      "id": "p4",
      "name": "Emily White",
      "age": 55,
      "admissionDate": "2024-07-23T12:00:00Z",
      "lastUpdated": "2024-07-23T12:00:00Z",
      "gender": "Female",
      "feeding": "",
      "sofaScore": 9,
      "apacheScore": 25,
      "diagnosis": "Heart Failure",
      "vasopressors": "",
      "anticoagulant": "",
      "isolationRequired": false,
      "canBeTransferred": false,
      "oxygenationType": ["Room Air"],
      "criticalValues": "",
      "icuFellow": "",
      "plan": "",
      "history": "",
      "labs": {}
    }
  ],
  "adminPassword": "S",
  "nextIcuId": 5,
  "nextHallId": 10,
  "nextBedId": 63
};
