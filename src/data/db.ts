

export const initialDbData = {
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
              "patient": {
                "id": "1234567890",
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
              }
            },
            {
              "id": "b2",
              "name": "2",
              "status": "CPR",
              "isBooked": false,
              "isUnavailable": false,
              "patient": {
                "id": "2345678901",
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
              }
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
              "patient": {
                "id": "3456789012",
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
              }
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
      "peekPassword": "Pp",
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
              "patient": {
                "id": "4567890123",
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
    },
    {
      "id": "3",
      "name": "Neurological ICU",
      "peekPassword": "P",
      "editPassword": "E",
      "supervisorPassword": "S",
      "units": "mg/dL",
      "halls": [
        {
          "id": "h9",
          "name": "A",
          "beds": [
            {
              "id": "b49",
              "name": "1",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b50",
              "name": "2",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        }
      ]
    },
    {
      "id": "4",
      "name": "BICU",
      "peekPassword": "Peek",
      "editPassword": "ICU Fellow",
      "supervisorPassword": "S",
      "units": "µmol/L",
      "halls": [
        {
          "id": "h5",
          "name": "A",
          "beds": [
            {
              "id": "b15",
              "name": "A1",
              "status": null,
              "isUnavailable": false,
              "isBooked": false,
              "patient": {
                "id": "1234567890",
                "name": "عبدالسميع عبدالمعين عبدالسلام عبدالهادي",
                "age": 90,
                "admissionDate": "2025-05-31T21:00:00.000Z",
                "gender": "Male",
                "criticalValues": "High PCO2, Low Hgb, High WBC, Low Platelets, Low Na",
                "sofaScore": 2,
                "apacheScore": 10,
                "isolationRequired": true,
                "canBeTransferred": true,
                "vasopressors": "Dopamin",
                "oxygenationType": [
                  "Ventilator"
                ],
                "diagnosis": "Sepsis",
                "feeding": "",
                "anticoagulant": "",
                "icuFellow": "obaidah",
                "plan": "DNR",
                "intubationDate": "2025-06-30T21:00:00.000Z",
                "lastUpdated": "2025-08-04T16:53:34.828Z",
                "history": "",
                "labs": {
                  "ph": "7.40",
                  "pco2": "80",
                  "hco3": "10",
                  "po2": "100",
                  "hgb": "5",
                  "wbc": "90",
                  "platelets": "10",
                  "na": "100",
                  "k": "3",
                  "cl": "50",
                  "bun": "20",
                  "cr": "500",
                  "glucose": "100",
                  "ca": "1.2"
                }
              }
            },
            {
              "id": "b18",
              "name": "A2",
              "status": null,
              "isBooked": true,
              "isUnavailable": false
            },
            {
              "id": "b21",
              "name": "A3",
              "status": null,
              "isUnavailable": false,
              "isBooked": false,
              "patient": {
                "id": "1235677897",
                "name": "Sara",
                "age": 6,
                "admissionDate": "2025-08-03T22:23:24.094Z",
                "gender": "Female",
                "criticalValues": "",
                "sofaScore": 4,
                "apacheScore": 6,
                "isolationRequired": true,
                "canBeTransferred": true,
                "vasopressors": "",
                "oxygenationType": [
                  "Tracheostomy"
                ],
                "diagnosis": "Dfhjbcc_n",
                "feeding": "",
                "anticoagulant": "",
                "icuFellow": "Obaidah",
                "plan": "",
                "history": "",
                "labs": {},
                "lastUpdated": "2025-08-03T22:24:08.925Z"
              }
            },
            {
              "id": "b22",
              "name": "A4",
              "status": null,
              "isBooked": false,
              "isUnavailable": false,
              "patient": {
                "id": "1234567890",
                "name": "محمد سعيد مصطفى عليان",
                "age": 50,
                "admissionDate": "2025-08-03T18:30:40.472Z",
                "gender": "Male",
                "criticalValues": "",
                "sofaScore": 20,
                "apacheScore": 30,
                "isolationRequired": true,
                "canBeTransferred": true,
                "vasopressors": "Noradrenaline",
                "oxygenationType": [
                  "BiPAP"
                ],
                "diagnosis": "Sepsis",
                "feeding": "",
                "anticoagulant": "",
                "icuFellow": "Obaidah ",
                "plan": "",
                "lastUpdated": "2025-08-04T13:46:15.620Z",
                "history": "",
                "labs": {}
              }
            },
            {
              "id": "b23",
              "name": "A5",
              "status": null,
              "isUnavailable": true,
              "isBooked": false
            },
            {
              "id": "b24",
              "name": "A6",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b25",
              "name": "A7",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b26",
              "name": "A8",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b27",
              "name": "A9",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b28",
              "name": "A10",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b29",
              "name": "A11",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b30",
              "name": "A12",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b31",
              "name": "A13",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b32",
              "name": "A38",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        },
        {
          "id": "h6",
          "name": "B",
          "beds": [
            {
              "id": "b10",
              "name": "B1",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b11",
              "name": "B2",
              "status": null,
              "isUnavailable": false,
              "isBooked": false
            },
            {
              "id": "b12",
              "name": "B3",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b13",
              "name": "B4",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b14",
              "name": "B5",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b19",
              "name": "B6",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b33",
              "name": "B7",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b34",
              "name": "B8",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b35",
              "name": "B9",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b36",
              "name": "B10",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b37",
              "name": "B11",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b38",
              "name": "B12",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b39",
              "name": "B13",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b40",
              "name": "B54",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b41",
              "name": "B55",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b42",
              "name": "Iso1",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b43",
              "name": "Iso2",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b44",
              "name": "Iso3",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b45",
              "name": "Iso4",
              "status": "Isolation",
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        },
        {
          "id": "h7",
          "name": "D",
          "beds": [
            {
              "id": "b16",
              "name": "D1",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b17",
              "name": "D2",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b20",
              "name": "D3",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b46",
              "name": "D4",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b47",
              "name": "D5",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b48",
              "name": "D6",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b51",
              "name": "D7",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b52",
              "name": "D8",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b53",
              "name": "D9",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b54",
              "name": "D10",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b55",
              "name": "D11",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b56",
              "name": "D12",
              "status": null,
              "isBooked": false,
              "isUnavailable": false
            },
            {
              "id": "b57",
              "name": "D13",
              "status": "CPR",
              "isBooked": false,
              "isUnavailable": false
            }
          ]
        }
      ]
    }
  ],
  "adminPassword": "Saja",
  "nextId": 5,
  "nextHallId": 10,
  "nextBedId": 63
};
