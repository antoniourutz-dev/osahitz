export const stories = [
  {
    "name": "Ane",
    "title": "Bi hitzordu, mezu bakarra",
    "desc": "Analisia aurreratu dute. Eta kontsulta?",
    "speaker": "Iker · Lankidea",
    "request": "Zein dira biharko orduak? Eta noiz deituko diogu Aneri?",
    "closing": "Dena argi. Analisia bakarrik aurreratu dute. Eguerdia baino lehen deitzen saiatuko gara.",
    "fields": [
      {
        "name": "Analisia",
        "values": [
          "09:15",
          "08:45",
          "16:30"
        ],
        "ok": 1,
        "feedback": "Gogoratu mezua. Analisia ordu erdi aurreratu dute."
      },
      {
        "name": "Kontsulta",
        "values": [
          "16:00",
          "08:45",
          "16:30"
        ],
        "ok": 2,
        "feedback": "Kontsultaren ordua ez da aldatu. Lau eta erdietan du."
      },
      {
        "name": "Deia",
        "values": [
          "Hamabiak baino lehen, ahal bada",
          "11:00etan, ziur",
          "12:00etan, nahitaez"
        ],
        "ok": 0,
        "feedback": "Anek deia lana hasi aurretik jaso nahi du. Ez dugu ordu zehatzik adostu."
      },
      {
        "name": "Zer zuzendu du Anek?",
        "values": [
          "Analisiaren ordua",
          "Kontsultaren eguna",
          "Autobusaren zenbakia"
        ],
        "ok": 0,
        "feedback": "Goizeko ordua gaizki entzun du tunelean."
      }
    ]
  },
  {
    "name": "Joxe",
    "title": "Non dago nire kontsulta?",
    "desc": "Gela aldatu dute eta Joxek ez du deia entzun.",
    "speaker": "Ane · Harrera",
    "request": "Joxek esan didana ondo jaso al dut? Lagunduko didazu laburtzen?",
    "closing": "Orain bai. Hamabigarren gelan dago, eta badakigu nola deitu behar diogun.",
    "fields": [
      {
        "name": "Gela",
        "values": [
          "7. gela",
          "12. gela",
          "17. gela"
        ],
        "ok": 1,
        "feedback": "Begiratu gaurko aldaketari, ez txartel zaharrari."
      },
      {
        "name": "Kokapena",
        "values": [
          "Beheko solairuan",
          "Bigarren solairuan",
          "Lehen solairuan"
        ],
        "ok": 2,
        "feedback": "Igogailuan lehen solairua aukeratu du Joxek."
      },
      {
        "name": "Nola deitu",
        "values": [
          "Hurbildu eta aurrez aurre esan",
          "Bozgorailutik berriz deitu",
          "Telefonoz bakarrik deitu"
        ],
        "ok": 0,
        "feedback": "Joxek aurpegia ikusi nahi du hitzak ulertzeko."
      },
      {
        "name": "Nondik igoko da?",
        "values": [
          "Eskaileretatik",
          "Leiho ondoko igogailutik",
          "Sarrerako igogailutik"
        ],
        "ok": 1,
        "feedback": "Sarrerakoa matxuratuta dago."
      }
    ]
  },
  {
    "name": "Miren",
    "title": "Eskaileretako mina",
    "desc": "Harreratik kontsultara, xehetasunik galdu gabe.",
    "speaker": "Aitor · Familia-medikua",
    "request": "Berrikus dezagun Mirenek esandakoa. Zer gertatzen zaio zehazki?",
    "closing": "Ados. Orain bere hitzekin jaso dugu zerk eragiten dion kezka.",
    "fields": [
      {
        "name": "Non",
        "values": [
          "Eskuineko belaunean",
          "Ezkerreko belaunean",
          "Ezkerreko orkatilan"
        ],
        "ok": 1,
        "feedback": "Mirenek eskuinaren eta ezkerraren arteko aldea zehaztu du."
      },
      {
        "name": "Noiztik",
        "values": [
          "Atzotik",
          "Duela hilabetetik",
          "Duela bi astetik"
        ],
        "ok": 2,
        "feedback": "Atzo gehiago nabaritu zuen. Lehenago hasi zen."
      },
      {
        "name": "Zer du gogoan",
        "values": [
          "Biloba eskolara oinez eramatea",
          "Mendiko lasterketa bat",
          "Autobusez lanera joatea"
        ],
        "ok": 0,
        "feedback": "Goizero egiten duen joan-etorria aipatu du."
      },
      {
        "name": "Nola gogoratuko du galdera?",
        "values": [
          "Bilobari eskatuta",
          "Telefonoz jasota",
          "Orri batean idatzita"
        ],
        "ok": 2,
        "feedback": "Kontsultan irakurtzeko prestatu du."
      }
    ]
  },
  {
    "name": "Oier eta Leire",
    "title": "Nik kontatuko dut!",
    "desc": "Oierrek berak azaldu nahi du zer gertatu zaion.",
    "speaker": "Leire · Ama",
    "request": "Etxera joan aurretik, gogora dezagun Oierrek zer eskatu duen.",
    "closing": "Eskerrik asko. Oierrek ere izan du berea kontatzeko aukera.",
    "fields": [
      {
        "name": "Nork hitz egin nahi du lehenengo?",
        "values": [
          "Amak bakarrik",
          "Oierrek",
          "Biek batera"
        ],
        "ok": 1,
        "feedback": "«Nik kontatuko dut» esan du Oierrek."
      },
      {
        "name": "Zer nahi du Oierrek?",
        "values": [
          "Lehenago zer egingo den jakitea",
          "Begirik ez ixtea",
          "Ama kanpoan geratzea"
        ],
        "ok": 0,
        "feedback": "«Kontatu lehenengo» eskatu du."
      },
      {
        "name": "Noiz nabaritzen du gehien?",
        "values": [
          "Goizean janztean",
          "Gauean lo egitean",
          "Pilota botatzean"
        ],
        "ok": 2,
        "feedback": "Oierrek patioan egiten duen jolasa aipatu du."
      },
      {
        "name": "Zer azalduko du Leirek?",
        "values": [
          "Etxean ikusi duena",
          "Patioan ikusi duena",
          "Nork jaurti duen pilota"
        ],
        "ok": 0,
        "feedback": "Leire ez zegoen patioan."
      }
    ]
  },
  {
    "name": "Koldo",
    "title": "Emaitzen zain",
    "desc": "Mezu bat heldu da, baina Koldok ez daki zer esan nahi duen.",
    "speaker": "Irati · Medikua",
    "request": "Bukatu aurretik, nola geratu gara Koldorekin?",
    "closing": "Hori da. Hitz egindakoa argi utzi dugu, emaitzarik aurreratu gabe.",
    "fields": [
      {
        "name": "Mezuak zer dio?",
        "values": [
          "Txostena eskuragarri dagoela",
          "Beste proba bat duela",
          "Gaur etorri behar duela"
        ],
        "ok": 0,
        "feedback": "Eskuragarri egoteak txostena ireki daitekeela esan nahi du."
      },
      {
        "name": "Zer eskatu du?",
        "values": [
          "Paperezko kopia bakarrik",
          "Azalpena medikuarekin",
          "Hitzordua bertan behera uztea"
        ],
        "ok": 1,
        "feedback": "Koldok txostena badu. Ulertu egin nahi du."
      },
      {
        "name": "Zer adostu dute?",
        "values": [
          "Gaur bertan dei bat",
          "Bihar goizean telefono bidez",
          "Ostegunean aurrez aurre"
        ],
        "ok": 2,
        "feedback": "Koldok aurrez aurreko aukera hautatu du eta hitzordua adostu dute."
      },
      {
        "name": "Zer adostu du Koldok?",
        "values": [
          "Bihar itzultzea",
          "Berririk dagoenean deia jasotzea",
          "Hitzordua aldatzea"
        ],
        "ok": 1,
        "feedback": "Zentroan geratuko da, mugikorra eskuan."
      }
    ]
  },
  {
    "name": "Nerea",
    "title": "Lanera itzuli aurretik",
    "desc": "Txandak, agiriak eta medikuari egin gabe geratu den galdera bat.",
    "speaker": "Unai · Harrera",
    "request": "Nerea lanera itzuli aurretik, argituko ditugu hiru kontu hauek?",
    "closing": "Prest. Agiria jasoko du, eta medikuarekin argituko du falta den galdera.",
    "fields": [
      {
        "name": "Zer behar du lanerako?",
        "values": [
          "Txosten osoa",
          "Baja-agiria",
          "Bertan egon izanaren agiria"
        ],
        "ok": 2,
        "feedback": "Lantokian kontsultara etorri dela adierazi behar du."
      },
      {
        "name": "Noiz jasoko du?",
        "values": [
          "Gaur, irten aurretik",
          "Bihar goizean",
          "Hurrengo astean"
        ],
        "ok": 0,
        "feedback": "Agiria prest dago eta oraindik zentroan da."
      },
      {
        "name": "Nork argituko du beste galdera?",
        "values": [
          "Harrerako langileak",
          "Medikuak berak",
          "Lantokiko arduradunak"
        ],
        "ok": 1,
        "feedback": "Nereak bere medikuarekin hitz egin nahi du."
      },
      {
        "name": "Nork daki Nerea zain dagoela?",
        "values": [
          "Nereak bakarrik",
          "Lankideak bakarrik",
          "Medikuak ere bai"
        ],
        "ok": 2,
        "feedback": "Abisua emanda dago."
      }
    ]
  },
  {
    "name": "Mikel",
    "title": "Zurginaren eskua",
    "desc": "Eskumuturra, laneko mugimendu bat eta txanda aldaketa.",
    "speaker": "Nahia · Fisioterapeuta",
    "request": "Mikelen fitxan hiru kontu idatzi ditut. Zuzenduko didazu gaizki jaso dudana?",
    "closing": "Orain argi dago. Torlojuak estutzean zer gertatzen zaion ikusiko dugu, eta ostiraleko ordua mantenduko dugu.",
    "fields": [
      {
        "name": "Non nabaritzen du mina?",
        "values": [
          "Eskuin eskumuturrean",
          "Ezker eskumuturrean",
          "Eskuin ukondoan"
        ],
        "ok": 0,
        "feedback": "Arkatza eskuineko eskuan erabiltzen du, eta alde horretan du mina."
      },
      {
        "name": "Zer egitean?",
        "values": [
          "Arkatza zorroztean",
          "Torlojuak estutzean",
          "Atea bultzatzean"
        ],
        "ok": 1,
        "feedback": "Bihurkina erabili du adibidean."
      },
      {
        "name": "Zein saio aldatu behar da?",
        "values": [
          "Ostiralekoa bakarrik",
          "Biak",
          "Asteazkenekoa bakarrik"
        ],
        "ok": 2,
        "feedback": "Ostiraleko ordua ondo datorkio."
      },
      {
        "name": "Zer aipatu du gaur?",
        "values": [
          "Giltza biratzea",
          "Atea bultzatzea",
          "Giltza hartzea"
        ],
        "ok": 0,
        "feedback": "Gaur etxeko sarraila aipatu du."
      }
    ]
  },
  {
    "name": "Fatima",
    "title": "Niri galdetu, mesedez",
    "desc": "Alabarekin etorri da. Batzuetan biek batera hitz egiten dute.",
    "speaker": "Alaia · Erizaina",
    "request": "Zer adostu dugu Fatimarekin, hurrengoan ere kontuan izateko?",
    "closing": "Berari galdetuko diogu lehenengo, eta amaieran nahi badu alabari ere emango diogu hitza.",
    "fields": [
      {
        "name": "Nork erantzun nahi du aurrena?",
        "values": [
          "Alabak",
          "Fatimak",
          "Biek batera"
        ],
        "ok": 1,
        "feedback": "«Nik neuk» esan du."
      },
      {
        "name": "Noiz sartuko da alaba?",
        "values": [
          "Amaieran, Fatimak nahi badu",
          "Kontsulta hasi orduko",
          "Ez da inoiz sartuko"
        ],
        "ok": 0,
        "feedback": "Fatimak tarte bat eskatu du bakarrik egoteko."
      },
      {
        "name": "Zer eraman nahi du idatzita?",
        "values": [
          "Medikuaren izena bakarrik",
          "Eguneko galdera guztiak",
          "Hurrengo hitzorduaren eguna eta ordua"
        ],
        "ok": 2,
        "feedback": "Agendarako bi datu eskatu ditu."
      },
      {
        "name": "Zer moldatu dugu?",
        "values": [
          "Gelaren zenbakia",
          "Letraren tamaina",
          "Hitzorduaren ordua"
        ],
        "ok": 1,
        "feedback": "Ondo ikusteko moduan idatzi dugu."
      }
    ]
  },
  {
    "name": "Unai",
    "title": "Bi kutxa berdintsu",
    "desc": "Botikaren izena, farmaziako oharra eta medikuaren deia.",
    "speaker": "Aritz · Medikua",
    "request": "Zer eskatu zuen Unaik, eta noiz deitu genezake berriz?",
    "closing": "Arrazoia egiaztatu behar dugu. Bigarren deia eguerditik aurrera egin dezakegu.",
    "fields": [
      {
        "name": "Zeri buruz ari da?",
        "values": [
          "Bi kutxei buruz",
          "Kutxa urdinari buruz",
          "Kutxa berdeari buruz"
        ],
        "ok": 2,
        "feedback": "Berdea aipatu du. Kolorea ez da identifikazio osoa."
      },
      {
        "name": "Zer eskatu du?",
        "values": [
          "Medikuak errezeta berrikustea",
          "Beste ordutegi bat inprimatzea",
          "Beste farmazia batera deitzea"
        ],
        "ok": 0,
        "feedback": "Arrazoia egiaztatzea eskatu du."
      },
      {
        "name": "Zein tarte adostu zuten hasieran?",
        "values": [
          "Ostiralean arratsaldez",
          "Ostiralean goizez",
          "Ostegunean arratsaldez"
        ],
        "ok": 1,
        "feedback": "Ostiraleko goiza adostu dute."
      },
      {
        "name": "Noiz dago libre bigarren deirako?",
        "values": [
          "12:00ak baino lehen",
          "12:00etan soilik",
          "12:00etatik aurrera"
        ],
        "ok": 2,
        "feedback": "Ez da ordu zehatza adostu."
      }
    ]
  }
];
export const cases = [
  {
    "speaker": "Ane",
    "title": "Bi hitzordu bihar",
    "info": "<span>Biharko agenda</span> <b>09:15</b> Analisia <b>16:30</b> Kontsulta",
    "steps": [
      {
        "line": "Egun on! Bihar bi hitzordu ditut. Zein da lehenengoa?",
        "hint": "Begiratu agendari. Zer du Anek goizean?",
        "choices": [
          [
            "Kontsulta duzu lehenengo.",
            "Kontsulta? Nik uste nuen arratsaldean zela.",
            "Begiratu berriro bi orduei. Zein da goizekoa?"
          ],
          [
            "Analisia duzu lehenengo.",
            true,
            "Bai, hori iruditzen zitzaidan."
          ],
          [
            "Goizean dituzu biak.",
            "Biak? Baina lau eta erdietan ere etorri behar dut, ezta?",
            "16:30 arratsaldeko ordua da."
          ]
        ]
      },
      {
        "line": "Eta zer ordutan dut analisia?",
        "hint": "09:15 esateko, erabili «eta laurdenetan».",
        "choices": [
          [
            "Bederatziak eta laurdenetan.",
            true,
            "Ados, 09:15ean."
          ],
          [
            "Bederatzi eta erdietan.",
            "Bederatzi eta erdietan? Nire orrian 09:15 jartzen du.",
            "Ordu erdiak 30 minutu ditu. Ordu laurdenak, 15."
          ],
          [
            "Bederatziak laurden gutxiagotan.",
            "Bederatziak baino lehen? Nik geroago zela uste nuen.",
            "«Laurden gutxiagotan» hurrengo ordurako hamabost minutu falta direnean erabiltzen da."
          ]
        ]
      },
      {
        "line": "Orduan, arratsaldean ez dut etorri behar?",
        "hint": "Kontsulta ere badu. Zehaztu zer ordutan.",
        "choices": [
          [
            "Ez, goizeko hitzordua bakarrik duzu.",
            "Eta kontsulta? Nork kendu dit?",
            "Bi hitzorduak ageri dira agendan."
          ],
          [
            "Bai, arratsaldean duzu analisia.",
            "Ez al da goizean analisia?",
            "Bereizi analisia eta kontsulta."
          ],
          [
            "Bai, lau eta erdietan duzu kontsulta.",
            true,
            "Orain bai! Goizean analisia eta arratsaldean kontsulta. Eskerrik asko!"
          ]
        ]
      }
    ],
    "phrase": "Analisia duzu lehenengo.",
    "why": "«Lehenengo» hitzak bi hitzorduen ordena argitzen du.",
    "transfer": "Bihar 10:15ean dut hitzordua. Nola esango didazu ordua euskaraz?",
    "model": "Hamarrak eta laurdenetan duzu hitzordua.",
    "alt": "Goizeko hamarrak eta laurdenetan.",
    "area": "Harrera",
    "story": 0,
    "role": "Harrerako langilea"
  },
  {
    "speaker": "Ane",
    "title": "Mezu bakarra",
    "info": "<span>Lehengo ordutegia</span> <b>09:15</b> Analisia <b>16:30</b> Kontsulta",
    "steps": [
      {
        "line": "Kaixo, Ane naiz berriro. Mezu bat iritsi zait. Bi hitzorduak aurreratu dizkidate, ezta?",
        "hint": "Oraindik ez dakizu zer dioen mezuak. Eskatu xehetasunak.",
        "choices": [
          [
            "Zer dio mezuak zehazki?",
            true,
            "Analisia aurreratu didate."
          ],
          [
            "Bai, biak aurreratu dizkizute.",
            "Biak? Mezuan hitzordu bakarra ikusten dut.",
            "Ez eman egiaztatutzat mezuan irakurri ez duzuna."
          ],
          [
            "Irakurriko didazu mezua?",
            true,
            "Bai, hemen daukat."
          ]
        ]
      },
      {
        "line": "«Biharko analisia 08:45ean izango da». Eta arratsaldeko kontsulta?",
        "hint": "Mezuak analisia aipatzen du. Beste hitzordua egiaztatu behar duzu.",
        "choices": [
          [
            "Kontsulta ere aurreratu dizutela dirudi.",
            "Orduan, lehenago joango naiz arratsaldean ere?",
            "«Dirudi» esateak zalantza uzten du. Esan zer egiaztatuko duzun."
          ],
          [
            "Kontsultaren ordua begiratuko dut.",
            true,
            "Bai, mesedez."
          ],
          [
            "Kontsulta ere 08:45ean izango da.",
            "Biak ordu berean? Nola egingo dut hori?",
            "Mezuak hitzordu bakarra aipatzen du."
          ]
        ],
        "variant": "Orain 08:45ean daukat. Arratsaldeko kontsultaz ez du ezer esaten. Kontsulta ere aurreratu didate?"
      },
      {
        "line": "Ba al dakizu dagoeneko zein ordutan joan behar dudan arratsaldean?",
        "info": "<span>Agenda eguneratua</span> Analisia <b>08:45</b> · Kontsulta <b>16:30</b>",
        "hint": "Begiratu eguneratutako agendari. Zein hitzordu geratu da bere horretan?",
        "choices": [
          [
            "Kontsulta ere aldatu dute, lauretara.",
            "Lauretan? Lehen 16:30ean nuen.",
            "16:30 eta 16:00 ez dira ordu bera."
          ],
          [
            "Bi hitzorduak lehengo orduan dituzu.",
            "Eta goizeko mezua? Ez diot kasurik egin behar?",
            "Analisia aldatu da. Kontsulta, berriz, ez."
          ],
          [
            "Kontsulta lehengo orduan duzu, 16:30ean.",
            true,
            "Primeran. Goizean lehenago etorriko naiz eta arratsaldean betiko orduan."
          ]
        ]
      }
    ],
    "phrase": "Kontsultaren ordua begiratuko dut.",
    "why": "«Begiratuko dut» esanda, zer egingo duzun argitzen duzu, emaitza aurreratu gabe.",
    "transfer": "Fisioterapiako saioa aldatu didate. Erizainarekin dudan hitzordua ere aldatu da?",
    "model": "Begiratuko dut erizainarekin duzun hitzordua ere aldatu den.",
    "alt": "Orain egiaztatuko dut erizainaren hitzordua.",
    "area": "Telefonoa",
    "story": 0,
    "role": "Harrerako langilea"
  },
  {
    "speaker": "Iker",
    "title": "Hamabiak baino lehen",
    "info": "<span>Aneren oharra</span> «Ahal bada, deitu hamabiak baino lehen. Hamabietan lanean hasiko naiz.»",
    "steps": [
      {
        "line": "Anek deitzeko eskatu digula esan didate. Hamabietan deitzea komeni zaio?",
        "hint": "Bereizi «hamabietan» eta «hamabiak baino lehen».",
        "choices": [
          [
            "Bai, hamabietan hasten da lanean eta.",
            "Lanean ari dela deitzea nahi du, orduan?",
            "Anek lana hasi aurretik jaso nahi du deia."
          ],
          [
            "Nahiago du hamabiak baino lehen deitzea.",
            true,
            "Ados. Egutegia begiratuko dut."
          ],
          [
            "Hamabietatik aurrera deitzeko eskatu du.",
            "Lanean hasten denetik aurrera, alegia?",
            "«Aurrera» eta «baino lehen» kontrako norabideak dira hemen."
          ]
        ]
      },
      {
        "line": "Hamaiketan tarte bat izango dudala uste dut. Ordu hori baieztatuko diot?",
        "hint": "Tartea ez dago ziurtatuta. Mezua ematean gorde zalantza hori.",
        "choices": [
          [
            "Esan lehenago deitzen saiatuko garela.",
            true,
            "Horrela ez diogu ordu zehatzik aginduko."
          ],
          [
            "Bai, esan hamaiketan deituko diozula.",
            "Eta tarterik ez badut? Hitzeman egingo nioke.",
            "«Uste dut» ez da baieztapena. Erabili «saiatu»."
          ],
          [
            "Esan ezinezkoa dela goizean deitzea.",
            "Baina baliteke hamaiketan tartea izatea.",
            "Aukera bat dago oraindik. Ez itxi aukera hori."
          ]
        ]
      },
      {
        "line": "Ohar labur bat utziko dut hurrengo txandarako. Zer idatziko dugu?",
        "hint": "Jaso zer eskatu duen eta zer dagoen baieztatzeko.",
        "choices": [
          [
            "Aneri 11:00etan deituko diogu. Ordua adostuta dago.",
            "Nork baieztatu du ordua?",
            "Ez dago deia egiteko ordu finkorik."
          ],
          [
            "Anek esan du hamabietan deituko digula. Bere deiaren zain geratuko gara.",
            "Ez genion guk deitu behar?",
            "Bereizi nork deituko duen eta nori."
          ],
          [
            "Ahal bada, deitu hamabiak baino lehen. Ordua zehaztu gabe dago.",
            true,
            "Hori da. Hurrengo txandakoek ere argi izango dute."
          ]
        ]
      }
    ],
    "phrase": "Deitzen saiatuko garela esan diot.",
    "why": "«Saiatuko gara» esapideak asmoa adierazten du, ordu zehatzik agindu gabe.",
    "transfer": "Lankideak esan du agiria gaur prest edukitzen saiatuko dela. Zer esango diozu agiria eskatu duenari?",
    "model": "Gaur prestatzen saiatuko gara, baina ezin dizut ziurtatu.",
    "alt": "Baliteke gaur prest egotea. Oraindik ezin dizut baieztatu.",
    "area": "Lankideak",
    "story": 0,
    "role": "Harrerako langilea"
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Joxe",
    "title": "Txartel zaharra",
    "info": "Gaurko aldaketa · 7. gelako kontsulta 12. gelan da, lehen solairuan. Igogailua sarreraren ezkerrean dago.",
    "story": 1,
    "steps": [
      {
        "line": "Egun on. Hemen jartzen du zazpigarren gelara joateko, baina atea itxita dago.",
        "hint": "Azaldu gaurko aldaketa.",
        "choices": [
          [
            "Gaur hamabigarren gelan hartuko zaituzte.",
            true,
            "A, horregatik dago itxita!"
          ],
          [
            "Gaur zazpigarren gelan itxaron behar duzu.",
            "Baina atean beste toki batera joateko dio.",
            "Txartela zaharra da. Gaurko oharra da gakoa."
          ],
          [
            "Aldatu egin dizute hitzordua beste egun batera.",
            "Gaur ez didate arretarik emango, orduan?",
            "Gela aldatu da, ez eguna."
          ]
        ]
      },
      {
        "line": "Zein solairutan dago? Ez naiz hemengoa.",
        "hint": "Esan solairua, ez gelaren zenbakia.",
        "choices": [
          [
            "Lehen solairuan dago.",
            true,
            "Ondo, bat gora."
          ],
          [
            "Solairu bat igo behar duzu.",
            true,
            "Lehenengora, beraz."
          ],
          [
            "Hamabigarrena da, korridorearen amaieran.",
            "Bai, baina gora igo behar dut?",
            "Gela zein den badaki. Non dagoen galdetu du."
          ]
        ]
      },
      {
        "line": "Eskailerak saihestu nahi nituzke. Nondik joan naiteke?",
        "hint": "Adierazi igogailua non dagoen.",
        "choices": [
          [
            "Sarreran, ezkerretara duzu igogailua.",
            true,
            "Ikusten dut. Eskerrik asko!"
          ],
          [
            "Sartu eta eskuinetara duzu igogailua.",
            "Eskuinean eskailerak ikusten ditut.",
            "Begiratu sarrerako oharrean zein alde aipatu den."
          ],
          [
            "Igo eskaileretatik lehen solairuraino.",
            "Badago eskailerak hartu gabe igotzerik?",
            "Joxek beste bide bat eskatu du."
          ]
        ],
        "variant": "Nahiago nuke eskaileretatik ez igo. Non dago igogailua?"
      }
    ],
    "phrase": "Sarreran, ezkerretara duzu igogailua.",
    "why": "Erreferentzia bat emanez gero, errazagoa da bidea aurkitzea.",
    "transfer": "Komuna eskuinean dago, sartu bezain laster. Nola azalduko duzu?",
    "model": "Sartu eta berehala, eskuinean duzu komuna.",
    "alt": "Sartu bezain laster ikusiko duzu, eskuinetara."
  },
  {
    "area": "Erizaintza",
    "role": "Erizaina",
    "speaker": "Joxe",
    "title": "Deia entzun ezinik",
    "info": "Joxe 12. gelaren ondoan dago. Zarata handia dago itxarongelan.",
    "story": 1,
    "steps": [
      {
        "line": "Luzaroan egon naiz hemen. Ez dakit dagoeneko deitu didazuen.",
        "hint": "Ez dakizu oraindik txanda igaro den. Esan zer egiaztatuko duzun.",
        "choices": [
          [
            "Begiratuko dut ea deitu dizuten.",
            true,
            "Eskertuko nizuke."
          ],
          [
            "Zure txanda pasatu dela ematen du.",
            "Orduan, etxera joan behar dut?",
            "Ez aurreratu egiaztatu gabeko ondoriorik."
          ],
          [
            "Oraindik ez dizute deitu, lasai.",
            "Ziur? Nire abizena entzun dudalakoan nago.",
            "Ez dago deia egin den ala ez esateko daturik."
          ]
        ]
      },
      {
        "line": "Jende asko ari da hizketan. Aurpegia ikusten badizut, hobeto ulertuko dizut.",
        "hint": "Egokitu hitz egiteko modua Joxek eskatutakoari.",
        "choices": [
          [
            "Zuregana hurbilduko naiz hitz egitera.",
            true,
            "Horrela askoz hobeto."
          ],
          [
            "Ozenago esango dut hemendik bertatik.",
            "Zaila egiten zait hain urrutitik ulertzea.",
            "Aurpegia ikustea eskatu du, ez bolumena igotzea."
          ],
          [
            "Bozgorailutik berriz deitzeko esango diet.",
            "Hortik ez dut ondo entzuten.",
            "Zarata dago. Eskaini aurrez aurre hitz egiteko aukera."
          ]
        ]
      },
      {
        "line": "Medikuari ere esango diozu, mesedez?",
        "hint": "Laburtu Joxeren eskaera, ezer gehitu gabe.",
        "choices": [
          [
            "Bai, aurrez aurre hitz egiteko esango diot.",
            true,
            "Horixe behar dut, eskerrik asko."
          ],
          [
            "Bai, telefonoz deitzea nahiago duzula esango diot.",
            "Ez, nahiago dut aurrean izan.",
            "Telefonoan ezin dio aurpegia ikusi."
          ],
          [
            "Bai, beti lehenengo deitzeko esango diot.",
            "Ez dut txanda aurreratu nahi.",
            "Eskaera komunikatzeko moduari buruzkoa da."
          ]
        ]
      }
    ],
    "phrase": "Begiratuko dut ea deitu dizuten.",
    "why": "«Ea» baliagarria da oraindik egiaztatu ez duzun zerbait adierazteko.",
    "transfer": "Ez dakizu agiria prest dagoen. Zer esango diozu zain dagoenari?",
    "model": "Begiratuko dut ea agiria prest dagoen.",
    "alt": "Oraintxe egiaztatuko dut prest dagoen ala ez."
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Joxe",
    "title": "Atean bertan",
    "info": "Joxe kontsultan sartu da. Erizainak esan dizu aurrez aurre hobeto ulertzen duela.",
    "story": 1,
    "steps": [
      {
        "line": "Barkatu, ordenagailuari begira zaudenean ez dizut ondo ulertzen.",
        "hint": "Erakutsi Joxeri entzun diozula.",
        "choices": [
          [
            "Arrazoi duzu. Horrela, aurrez aurre, hobeto?",
            true,
            "Bai, orain ondo entzuten dizut."
          ],
          [
            "Pantailan idatziko dut esaten ari naizena.",
            "Nahiago nuke zuri begira hitz egin.",
            "Joxek ez du testurik eskatu."
          ],
          [
            "Errepikatuko dizut ordenagailuan idazten dudan bitartean.",
            "Orduan ere ez dizut aurpegia ikusiko.",
            "Aldatu gorputzaren jarrera, hitzak errepikatzeaz gain."
          ]
        ]
      },
      {
        "line": "Bi gauza esan nahi nizkizun, baina ez dakit nondik hasi.",
        "hint": "Utzi lehentasuna berari ematen.",
        "choices": [
          [
            "Zerk kezkatzen zaitu gehien?",
            true,
            "Azkenaldian lo gutxi egiten dut."
          ],
          [
            "Zertaz hitz egin nahi duzu lehenengo?",
            true,
            "Loari buruz, batez ere."
          ],
          [
            "Lehenengo, atzoko probaren emaitzaz hitz egingo dugu.",
            "Ez nekien atzo probarik egin zidatenik.",
            "Ez asmatu gaia. Eskatu Joxeri aukeratzeko."
          ]
        ]
      },
      {
        "line": "Eta bestea ahaztuko zaidala beldur naiz.",
        "hint": "Bi gaiak jaso nahi dituzu, hurrenkera adostuta.",
        "choices": [
          [
            "Idatz dezagun bestea ere, ahaztu baino lehen.",
            true,
            "Bai, bigarrena laneko ordutegia da. Horrela lasaiago nago."
          ],
          [
            "Orduan, loarena beste egun baterako utziko dugu.",
            "Baina horixe da gehien kezkatzen nauena.",
            "Lehen gaia aukeratua du. Ez baztertu."
          ],
          [
            "Bigarren kontua gogoratuko duzu gero.",
            "Horretaz ez nago hain ziur.",
            "Eskaini bi gaiak gogoan izateko modu bat."
          ]
        ],
        "variant": "Baina loarena kontatzen hasten banaiz, bestea ahaztuko zait."
      }
    ],
    "phrase": "Zerk kezkatzen zaitu gehien?",
    "why": "Galdera irekiak bere lehentasuna azaltzeko tartea ematen dio Joxeri.",
    "transfer": "Bi galdera ekarri ditu beste pertsona batek. Nola adostuko duzue nondik hasi?",
    "model": "Zein argitu nahi duzu lehenengo?",
    "alt": "Bietatik, zein da zuretzat garrantzitsuena?"
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Miren",
    "title": "Jende aurrean",
    "info": "Miren mostradorean dago. Ondoan gela lasai bat dago libre.",
    "story": 2,
    "steps": [
      {
        "line": "Medikuarekin egon nahi nuke, baina hemen denek entzuten dute…",
        "hint": "Eman lasai hitz egiteko aukera.",
        "choices": [
          [
            "Ondoko gelara joango gara, nahi baduzu.",
            true,
            "Bai, eskerrik asko."
          ],
          [
            "Hemen bertan esango didazu zer gertatzen zaizun?",
            "Hainbeste jenderen aurrean ez nuke nahi.",
            "Entzun zerk kezkatzen duen tokia aukeratzean."
          ],
          [
            "Orduan, beste egun batean itzuli nahi duzu?",
            "Ez, gaur galdetu nahi nuke.",
            "Beste toki bat eskaini, ez beste egun bat."
          ]
        ]
      },
      {
        "line": "Ez dakit zer eskatu behar dudan. Belauneko kontu bat da.",
        "hint": "Galdetu zer laguntza nahi duen, azalpen klinikorik eskatu gabe.",
        "choices": [
          [
            "Medikuarekin hitzordua jarri nahi duzu?",
            true,
            "Bai, nire medikuarekin."
          ],
          [
            "Hitzordua bilatuko dizut, nahi baduzu.",
            true,
            "Eskerrik asko. Nire medikuarekin, mesedez."
          ],
          [
            "Agiri bat jasotzera zatoz, orduan?",
            "Ez, medikuarekin egon nahi nuke.",
            "Mirenek lehen esan dizu norekin hitz egin nahi duen."
          ]
        ]
      },
      {
        "line": "Ahal bada, aurrez aurre. Telefonoz ez naiz ondo moldatzen.",
        "hint": "Eskaera egiaztatu, ordurik asmatu gabe.",
        "choices": [
          [
            "Aurrez aurreko hitzordua bilatuko dizut.",
            true,
            "Horixe, aurrez aurre. Eskerrik asko."
          ],
          [
            "Medikuak telefonoz deitzeko eskatuko dut.",
            "Nahiago nuke hona etorri.",
            "Gorde aukeratu duen arreta mota."
          ],
          [
            "Gaur bertan hartuko zaitu zure medikuak.",
            "Ba al dago gaurko ordurik?",
            "Oraindik ez duzu agenda begiratu."
          ]
        ],
        "variant": "Telefonoz kostatu egiten zait azaltzea. Etor naiteke kontsultara?"
      }
    ],
    "phrase": "Ondoko gelara joango gara, nahi baduzu.",
    "why": "«Nahi baduzu» esanda, erabakia solaskidearen esku uzten duzu.",
    "transfer": "Pertsona batek ez du itxarongelan hitz egin nahi. Nola eskainiko diozu beste leku bat?",
    "model": "Leku lasaiago batera joango gara?",
    "alt": "Nahi baduzu, beste gela batean hitz egingo dugu."
  },
  {
    "area": "Erizaintza",
    "role": "Erizaina",
    "speaker": "Miren",
    "title": "Noiztik eta noiz",
    "info": "Mirenek esandakoa ondo ulertu duzula ziurtatu nahi duzu.",
    "story": 2,
    "steps": [
      {
        "line": "Belaun honek ematen dit lanik handiena. Beti seinalatzen dut, baina ez dut esaten zein den.",
        "hint": "Galdetu zein aldetan duen mina.",
        "choices": [
          [
            "Zein belaunetan duzu mina?",
            true,
            "Ezkerrekoan."
          ],
          [
            "Ezkerrekoan ala eskuinekoan?",
            true,
            "Ezkerrekoan, bai."
          ],
          [
            "Eskuineko belauna da, ezta?",
            "Ez, bestea da.",
            "Ez egin alde bati buruzko suposiziorik."
          ]
        ]
      },
      {
        "line": "Atzo askoz gehiago nabaritu nuen.",
        "hint": "Atzokoa eta hasiera bereizi.",
        "choices": [
          [
            "Eta noiz hasi zitzaizun mina?",
            true,
            "Duela bi aste, gutxi gorabehera."
          ],
          [
            "Atzo hasi zitzaizun, beraz.",
            "Ez, lehen ere banuen.",
            "«Gehiago» esateak aurretik ere bazuela adieraz dezake."
          ],
          [
            "Ordutik ez duzu berriro minik izan?",
            "Gaur ere badut. Hasieraz ari zara?",
            "Lehen aldia argitu nahi duzu."
          ]
        ],
        "variant": "Aspalditik daukat, baina atzo askoz gehiago nabaritu nuen."
      },
      {
        "line": "Eskaileretan nabaritzen dut batez ere.",
        "hint": "Zehaztu zein norabidetan.",
        "choices": [
          [
            "Igotzean ala jaistean?",
            true,
            "Jaistean, batez ere. Igotzean ia ez."
          ],
          [
            "Igotzean bakarrik, beraz?",
            "Ez, alderantziz.",
            "Aukerak eman, erantzuna aurrez erabaki gabe."
          ],
          [
            "Orduan, beti berdin egiten dizu min?",
            "Eskaileretan gehiago, esan dizudan bezala.",
            "Bereizi eskailerak igotzea eta jaistea."
          ]
        ]
      }
    ],
    "phrase": "Eta noiz hasi zitzaizun mina?",
    "why": "«Noiz hasi» eta «noiz nabaritzen duzu» galdera desberdinak dira.",
    "transfer": "«Gaur gehiago nabaritu dut». Nola galdetuko duzu lehen aldiaz?",
    "model": "Noiz nabaritu zenuen lehen aldiz?",
    "alt": "Noiztik duzu min hori?"
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Miren",
    "title": "Kontatu ez dudana",
    "info": "Mirenek bi aste daramatza ezkerreko belaunean mina duela. Eskailerak jaistean nabaritzen du gehien.",
    "story": 2,
    "steps": [
      {
        "line": "Ez dakit ondo azaldu dudan. Zer ulertu didazu?",
        "hint": "Laburtu aldeaz eta mugimenduaz esan duena.",
        "choices": [
          [
            "Ezkerreko belaunean, batez ere jaistean. Hala da?",
            true,
            "Bai, horixe."
          ],
          [
            "Eskuineko belaunean, batez ere jaistean. Hala da?",
            "Ez, ezkerrean.",
            "Egokitu aldea Mirenen ikuspegitik."
          ],
          [
            "Ezkerreko belaunean, eskailerak igotzean, ezta?",
            "Jaistean da okerrena.",
            "«Igo» eta «jaitsi» bereizi."
          ]
        ]
      },
      {
        "line": "Badago beste gauza bat… Egunero bilobarekin ateratzen naiz.",
        "hint": "Sakondu eguneroko kezkan.",
        "choices": [
          [
            "Zerk kezkatzen zaitu irteera horietan?",
            true,
            "Goizero oinez eramaten dut eskolara."
          ],
          [
            "Ezin zara etxetik atera, orduan?",
            "Bai, egunero ateratzen naiz.",
            "Esan duenetik abiatu, ondoriorik atera gabe."
          ],
          [
            "Bilobak ere badu belauneko minik?",
            "Ez, neure buruaz ari naiz.",
            "Galdetu zer esan nahi duen irteerekin."
          ]
        ]
      },
      {
        "line": "Ez nuke hori egiteari utzi nahi. Ez da paseotxo bat bakarrik.",
        "hint": "Jaso harentzat garrantzitsua dena, promesarik egin gabe.",
        "choices": [
          [
            "Biloba eskolara eramaten jarraitu nahi duzu, ezta?",
            true,
            "Bai. Hori da niretzat garrantzitsuena."
          ],
          [
            "Orain arteko paseoak laburtu nahi dituzu, ezta?",
            "Ez, eskolara iritsi behar dugu.",
            "Helburua ez da ibilaldia laburtzea."
          ],
          [
            "Biloba beste norbaitek eramatea nahi duzu?",
            "Hain zuzen, nik eraman nahi dut.",
            "Gorde berak egin nahi duena."
          ]
        ]
      }
    ],
    "phrase": "Zer da zuretzat garrantzitsuena?",
    "why": "Batzuetan eguneroko eginkizun batek azaltzen du zerk kezkatzen duen pertsona.",
    "transfer": "Lanera bizikletaz joaten den pertsona batek kezka bat aipatu du. Zer galdetuko diozu?",
    "model": "Zerk kezkatzen zaitu lanerako bidean?",
    "alt": "Nola eragiten dizu horrek egunerokoan?"
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Leire",
    "title": "Norentzat da hitzordua?",
    "info": "Leire semearekin etorri da. Familian bi hitzordu dituzte aste honetan.",
    "story": 3,
    "steps": [
      {
        "line": "Egun on. Biok gara etxe berekoak eta bi mezu iritsi zaizkigu. Nahastu egin naiz.",
        "hint": "Argitu zein hitzordu egiaztatu nahi duen.",
        "choices": [
          [
            "Norena begiratuko dugu lehenengo?",
            true,
            "Oier semearena."
          ],
          [
            "Norena egiaztatuko dugu?",
            true,
            "Semearena, Oierrena."
          ],
          [
            "Zure hitzordua aldatuko dugu, orduan?",
            "Ez nuen ezer aldatu nahi.",
            "Lehenik, zein hitzordu den argitu."
          ]
        ]
      },
      {
        "line": "Mezu batean «Pediatria, gaur, 10:00» jartzen du. Bestean «Familia-medikuntza, ostirala».",
        "hint": "Zein mezu dagokio haurrari?",
        "choices": [
          [
            "Oierrena gaurkoa da, goizeko hamarretakoa.",
            true,
            "Ados, garaiz iritsi gara."
          ],
          [
            "Oierrena ostiralekoa da, beraz.",
            "Ostiralean nire medikuarekin dut hitzordua.",
            "Bilatu pediatriako mezua."
          ],
          [
            "Gaur dituzue bi hitzorduak, bata bestearen atzetik.",
            "Eta ostiraleko mezua?",
            "Mezuetan bi egun ageri dira."
          ]
        ],
        "variant": "Hara, hemen ditut biak. Ostiralean familia-medikuntzakoa eta gaur 10:00etan pediatriakoa."
      },
      {
        "line": "Semeak berak kontatu nahi du zer gertatu zaion. Norekin hitz egin dezake?",
        "hint": "Oierrek kontsultan hitz egin nahi du. Bereizi harrera eta kontsulta.",
        "choices": [
          [
            "Oier, kontsultan kontatuko diozu pediatrari, nahi baduzu.",
            true,
            "Oso ondo. Hori nahi du berak ere."
          ],
          [
            "Kontatu orain hemen dena, Oier, eta nik idatziko dut.",
            "Hobe barruan kontatzen badu, ezta?",
            "Ez eskatu xehetasunik jende aurrean."
          ],
          [
            "Barruan amak hitz egingo du zure ordez, Oier.",
            "Berak esan nahi du, hain zuzen.",
            "Eman haurrari hitz egiteko aukera."
          ]
        ],
        "info": "Erantzun zuzen-zuzenean Oierri. Kontsultan hitz egin nahi du."
      }
    ],
    "phrase": "Norena begiratuko dugu lehenengo?",
    "why": "«Norena» erabil dezakezu bi pertsonaren hitzorduak bereizteko.",
    "transfer": "Bi agiri ekarri dituzte. Zein aztertu nahi duten galdetu.",
    "model": "Zein agiri begiratuko dugu lehenengo?",
    "alt": "Zein argitu nahi duzue aurrena?"
  },
  {
    "area": "Erizaintza",
    "role": "Pediatriako erizaina",
    "speaker": "Oier",
    "title": "Lehenengo, kontatu",
    "info": "Oier amarekin dago. Mahai gainean besoa neurtzeko zinta bat dago.",
    "story": 3,
    "steps": [
      {
        "line": "Zer da hori? Ez didazu ezustean jarriko, ezta?",
        "hint": "Eman azalpena, eta utzi Oierri galdetzen.",
        "choices": [
          [
            "Zinta bat da. Erakutsiko dizut nola erabiltzen den?",
            true,
            "Bai, erakutsi."
          ],
          [
            "Besoa neurtzeko da. Ikusi nahi duzu?",
            true,
            "Bai, lehenengo ikusi nahi dut."
          ],
          [
            "Amari azalduko diot gero zertarako den.",
            "Baina nik ere jakin nahi dut.",
            "Galdera Oierrek egin du."
          ]
        ]
      },
      {
        "line": "Nire hartzatxoarekin probatuko dugu lehenengo?",
        "hint": "Hartu kontuan haurraren proposamena.",
        "choices": [
          [
            "Bai, erakutsi hartzatxoaren besoa.",
            true,
            "Hemen duzu. Begira, zinta besoaren inguruan!"
          ],
          [
            "Ama izango da lehenengoa, ezta?",
            "Nik hartzatxoarekin egin nahi nuen.",
            "Oierrek beste lagun bat aukeratu du."
          ],
          [
            "Zuk esan arte utziko dugu hartzatxoa kanpoan.",
            "Baina nirekin edukitzea nahi dut.",
            "Erabili jostailua azalpena emateko."
          ]
        ],
        "variant": "Begira, nire hartzatxoak ere besoa dauka. Berari jarriko diozu aurrena?"
      },
      {
        "line": "Orain niri? Prest nagoenean esango dizut.",
        "hint": "Adostu nork emango duen hasteko seinalea.",
        "choices": [
          [
            "Ados. Zuk esan noiz hasi.",
            true,
            "Orain bai, prest nago!"
          ],
          [
            "Ongi, ama prest dagoenean hasiko gara.",
            "Eta ni?",
            "Oierrek berak esan nahi du noiz dagoen prest."
          ],
          [
            "Orduan, has gaitezen berehala.",
            "Itxaron, ez dizut oraindik esan!",
            "Entzun azken esaldia osorik."
          ]
        ]
      }
    ],
    "phrase": "Zuk esan noiz hasi.",
    "why": "Esaldi labur batek erabakia hartzeko tartea eman diezaioke haurrari.",
    "transfer": "Haur batek beste azalpen bat nahi du hasi aurretik. Zer esango diozu?",
    "model": "Zer azalduko dizut berriro?",
    "alt": "Erakutsiko dizut beste behin?"
  },
  {
    "area": "Medikuntza",
    "role": "Pediatra",
    "speaker": "Oier",
    "title": "Patioan gertatu zen",
    "info": "Ama ondoan dago. Oierrek berak kontatu nahi du gertatutakoa.",
    "story": 3,
    "steps": [
      {
        "line": "Amak badaki zer gertatu den, baina nik kontatu nahi dizut.",
        "hint": "Hasi haurrarekin, haren kontakizuna zuzendu gabe.",
        "choices": [
          [
            "Ados, Oier. Zer gertatu zen?",
            true,
            "Patioan jolasten ari ginen."
          ],
          [
            "Entzuten ari naiz. Konta egidazu.",
            true,
            "Patioan nengoen lagunekin."
          ],
          [
            "Amari galdetuko diot lehenengo nola gertatu zen.",
            "Nik hasi nahi nuen…",
            "Oierrek esan du lehen hitza hartu nahi duela."
          ]
        ]
      },
      {
        "line": "Batzuetan besoko mina izaten dut, baina ez beti.",
        "hint": "Utzi azaltzen zein unetan nabaritzen duen.",
        "choices": [
          [
            "Zer egiten ari zara mina nabaritzen duzunean?",
            true,
            "Pilota botatzen, normalean."
          ],
          [
            "Besoan min egiten dizu egun osoan, ezta?",
            "Ez, batzuetan bakarrik.",
            "«Batzuetan» eta «beti» bereizi."
          ],
          [
            "Lo egiten duzunean gertatzen zaizu batez ere?",
            "Ez, jolasten ari naizenean.",
            "Ez asmatu unea. Utzi berari esaten."
          ]
        ],
        "variant": "Besoan min egin zidan. Baina ez jolasten naizen bakoitzean."
      },
      {
        "line": "Eta amak ere badu zerbait esateko. Entzun nahi duzu?",
        "hint": "Laburtu Oierrena eta eman txanda amari.",
        "choices": [
          [
            "Pilota botatzean, beraz. Leire, zer ikusi duzu zuk?",
            true,
            "Bai, horixe. Ama, orain zuk!"
          ],
          [
            "Pilota hartzean, beraz. Leire, zuk zer diozu?",
            "Ez, botatzean!",
            "Botatzea eta hartzea ez dira mugimendu bera."
          ],
          [
            "Amak ere gauza bera esango du, ezta?",
            "Ez dakit. Galdetu berari.",
            "Eman txanda amari, haren erantzuna asmatu gabe."
          ]
        ]
      }
    ],
    "phrase": "Zer ikusi duzu zuk?",
    "why": "Galdera berak bi ikuspegi jasotzeko aukera ematen du.",
    "transfer": "Haur batek kontatu dizu zer gertatu zaion. Nola gonbidatuko duzu aita zerbait gehitzera?",
    "model": "Eta zuk, zer ikusi duzu?",
    "alt": "Baduzu zerbait gehitzeko?"
  },
  {
    "area": "Telefonoa",
    "role": "Harrerako langilea",
    "speaker": "Koldo",
    "title": "Zer esan nahi du mezuak?",
    "info": "Telefonoz ari zarete. Koldok abisu bat jaso du.",
    "story": 4,
    "steps": [
      {
        "line": "Emaitzei buruzko mezu bat iritsi zait. Berriz joan behar dudala esan nahi du?",
        "hint": "Eskatu mezuaren hitz zehatzak.",
        "choices": [
          [
            "Zer jartzen du mezuan, hitzez hitz?",
            true,
            "«Txostena eskuragarri duzu»."
          ],
          [
            "Beste proba baterako hitzordua izango da, ezta?",
            "Ez dut egunik edo ordurik ikusten.",
            "Oraindik ez dakizu zer dioen mezuak."
          ],
          [
            "Beraz, gaurko hitzordua aldatu nahi duzu?",
            "Ez dut gaurko hitzordurik.",
            "Abisu bat eta hitzordu bat bereizi."
          ]
        ]
      },
      {
        "line": "«Eskuragarri» hori ez dut ondo ulertzen.",
        "hint": "Azaldu hitza hizkera arruntean.",
        "choices": [
          [
            "Txostena dagoeneko ikus dezakezula esan nahi du.",
            true,
            "Bai, orain ireki dut."
          ],
          [
            "Gaur etorri behar duzula esan nahi du.",
            "Ez du jartzen nora joan.",
            "Ez dago joateko agindurik mezuan."
          ],
          [
            "Txostena prestatzen ari direla esan nahi du.",
            "Orduan, zergatik ireki dezaket?",
            "«Eskuragarri» eta «prestatzen» ez dira gauza bera."
          ]
        ]
      },
      {
        "line": "Irakurri dut, baina medikuak azaltzea nahiko nuke.",
        "hint": "Eskaera laburtu, edukia interpretatu gabe.",
        "choices": [
          [
            "Medikuarekin hitz egin nahi duzu txostenaz, ezta?",
            true,
            "Hori da. Ez dut beste kopiarik behar."
          ],
          [
            "Paperezko kopia bat nahi duzu, ezta?",
            "Kopia badut, baina ez dut ulertzen.",
            "Dokumentua izatea eta ulertzea bereizi."
          ],
          [
            "Mezua berriro bidaltzea nahi duzu?",
            "Mezua ondo iritsi zait.",
            "Orain txostenari buruz ari da."
          ]
        ]
      }
    ],
    "phrase": "Zer jartzen du mezuan, hitzez hitz?",
    "why": "Hitz zehatzak entzuteak mezuaren esanahia argitzen laguntzen du.",
    "transfer": "Pantailan abisu bat agertu zaio eta ez daki zer egin. Nola galdetuko diozu?",
    "model": "Zer agertzen zaizu pantailan?",
    "alt": "Irakurriko didazu zer jartzen duen?"
  },
  {
    "area": "Lankideak",
    "role": "Harrerako langilea",
    "speaker": "Irati · Medikua",
    "title": "Medikuari mezua eman",
    "info": "Koldok txostena ireki du. Medikuarekin argitu nahi ditu zalantzak. Ahal bada, aurrez aurre.",
    "story": 4,
    "steps": [
      {
        "line": "Koldok berriz deitu duela esan didate. Ezin izan du txostena ireki?",
        "hint": "Zuzendu abiapuntua, Koldoren zailtasuna zehaztuz.",
        "choices": [
          [
            "Ireki du, baina ez du ondo ulertu.",
            true,
            "A, ados. Badauka, beraz."
          ],
          [
            "Ez du mezurik jaso oraindik.",
            "Berriz bidaltzeko eskatu du, orduan?",
            "Gogoratu txostena ireki duela."
          ],
          [
            "Bai, sarbidearekin arazoak ditu oraindik.",
            "Laguntza teknikoa nahi du?",
            "Ez nahastu sarbidea eta ulermena."
          ]
        ]
      },
      {
        "line": "Zer eskatu dizu zehazki?",
        "hint": "Azaldu zer nahi duen eta norekin.",
        "choices": [
          [
            "Zuk txostena azaltzea nahi luke.",
            true,
            "Ulertuta."
          ],
          [
            "Zurekin hitz egin nahi du txostenaz.",
            true,
            "Ados, nirekin argitu nahi du."
          ],
          [
            "Kopia bat inprimatzeko eskatu dit.",
            "Paperean bakarrik?",
            "Txostena badu. Azalpena da eskaera."
          ]
        ]
      },
      {
        "line": "Telefonoz ala aurrez aurre?",
        "hint": "Bereizi lehentasuna eta derrigorrezko baldintza.",
        "choices": [
          [
            "Ahal bada, aurrez aurre nahiago du.",
            true,
            "Begiratuko dut noiz elkartu gaitezkeen."
          ],
          [
            "Telefonoz bakarrik egin dezakeela esan dit.",
            "Ez du etorri nahi?",
            "Aurrez aurreko arreta aipatu du."
          ],
          [
            "Telefonoz ez duela inola ere nahi esan du.",
            "Ezta beste aukerarik ez badago ere?",
            "«Ahal bada» ez da «ezinbestean»."
          ]
        ],
        "variant": "Telefonoz deitzeko eskatu dizu ala hona etorri nahi du?"
      }
    ],
    "phrase": "Ahal bada, aurrez aurre nahiago du.",
    "why": "«Ahal bada» esapideak lehentasuna adierazten du, beste aukerak itxi gabe.",
    "transfer": "Ahal badu, goizean etorri nahi du. Nola esango diozu lankideari?",
    "model": "Goizean etortzea nahiago du, ahal bada.",
    "alt": "Aukeran, goizez etorriko litzateke."
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Koldo",
    "title": "Txostena elkarrekin irakurri",
    "info": "Koldorekin aurrez aurreko hitzordua adostu duzu ostegunerako. Oraindik telefonoz ari zarete.",
    "story": 4,
    "steps": [
      {
        "line": "Ostegunera arte luze egingo zait. Txosteneko hitz batek kezkatu nau.",
        "hint": "Entzun kezka, eta eskatu zehazteko.",
        "choices": [
          [
            "Ulertzen dut. Zein hitzek kezkatu zaitu?",
            true,
            "«Jarraipena» jartzen du."
          ],
          [
            "Hitzorduaren orduak kezkatzen zaitu, ezta?",
            "Ez, txostenean irakurri dudanak.",
            "Ordua eta txosteneko edukia bereizi."
          ],
          [
            "Txostena berriz bidaltzeko esango dut.",
            "Badaukat aurrean. Hitz bat da kontua.",
            "Ez dago beste kopia baten beharrik."
          ]
        ]
      },
      {
        "line": "Ez dakit zer den jarraipena. Hitz errazagoekin esango didazu?",
        "hint": "Azaldu zer esan nahi duzun, datarik edo probarik gehitu gabe.",
        "choices": [
          [
            "Aurrerago berriro begiratuko dugu nola zauden.",
            true,
            "Orain ulertu dut."
          ],
          [
            "Hurrengo kontrolean bilakaera baloratzea.",
            "Kontrola? Bilakaera? Galdu egin naiz berriro.",
            "Erabili eguneroko hitzak termino teknikoak ordezkatzeko."
          ],
          [
            "Ostegunean beste proba bat egingo dizutela.",
            "Hori ez didate esan. Non jartzen du?",
            "Ez dago proba berri bati buruzko daturik."
          ]
        ]
      },
      {
        "line": "Eta ostegunean zuek deituko didazue ala ni joango naiz?",
        "hint": "Ekarri gogora adostutako arreta mota.",
        "choices": [
          [
            "Ostegunean hemen elkartuko gara, aurrez aurre.",
            true,
            "Ederki, txostena ekarriko dut."
          ],
          [
            "Ostegunean telefonoz hitz egingo dugu berriro.",
            "Nik uste nuen hara joatekoa nintzela.",
            "Oraingo deia eta hurrengo hitzordua ezberdinak dira."
          ],
          [
            "Ostegunean deituko dizut eguna adosteko.",
            "Ez al genuen dagoeneko adostu?",
            "Eguna eta arreta mota adostuta daude."
          ]
        ]
      }
    ],
    "phrase": "Zein hitzek kezkatu zaitu?",
    "why": "Hitz jakin bati buruz galdetuta, azalpena puntu horretara egokitu dezakezu.",
    "transfer": "Txosten osoa berriz irakurri ordez, nola galdetuko diozu zer argitu nahi duen?",
    "model": "Zein zati azalduko dizut berriro?",
    "alt": "Nondik hasiko gara?"
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Nerea",
    "title": "Azken galdera bat",
    "info": "Kontsulta amaitzear dago. Nerea berokia janzten hasi da, baina berriro eseri da.",
    "story": 5,
    "steps": [
      {
        "line": "Barkatu… Badakit denboraz larri zabiltzala, baina beste gauza bat daukat.",
        "hint": "Eman aukera falta den gaia azaltzeko.",
        "choices": [
          [
            "Esadazu, zer geratu zaigu argitzeko?",
            true,
            "Lanerako paper bat behar dut."
          ],
          [
            "Jakina. Zer galdetu nahi zenidan?",
            true,
            "Lanerako agiri bat behar dut."
          ],
          [
            "Hurrengoan kontatuko didazu, ezta?",
            "Gaur bertan behar dudan zerbait da.",
            "Galdetu zer den, gero noiz landu erabaki ahal izateko."
          ]
        ]
      },
      {
        "line": "Lanean esan didate gaur hemen egon naizela erakutsi behar dudala.",
        "hint": "Bereizi bertaratze-agiria eta txosten klinikoa.",
        "choices": [
          [
            "Hona etorri zarela jasotzen duen agiria, ezta?",
            true,
            "Bai, horixe besterik ez."
          ],
          [
            "Gaurko kontsultaren txosten osoa behar duzu?",
            "Ez, ez didate horrelakorik eskatu.",
            "Gaur hemen egon dela egiaztatu nahi du."
          ],
          [
            "Baja-agiriari buruz ari zara, orduan?",
            "Ez, oraintxe noa lanera.",
            "Ez nahastu lanera joan ezina eta kontsultara etorri izana."
          ]
        ],
        "variant": "Gaur kontsultan egon naizela erakusteko eskatu didate."
      },
      {
        "line": "Zer eskatuko dut harreran? Ez zait hitza ateratzen.",
        "hint": "Eman berak erabil dezakeen esaldi bat.",
        "choices": [
          [
            "Esan «Hemen egon naizela ziurtatzeko agiria behar dut».",
            true,
            "Hori gogoratuko dut. Eskerrik asko."
          ],
          [
            "«Bertaratze-agiria behar dut» esan dezakezu.",
            true,
            "Bertaratze-agiria. Oso ondo."
          ],
          [
            "Esan «Agiri guztiak jaso nahi ditut».",
            "Baina bakarra behar dut.",
            "Zehaztu zein agiri nahi duen."
          ]
        ],
        "info": "Zentro honetan harreran eska dezake Nereak agiria. Eman erabiltzeko moduko esaldia."
      }
    ],
    "phrase": "Zer geratu zaigu argitzeko?",
    "why": "«Zaigu» erabilita, elkarrekin egindako elkarrizketari buruz ari zara.",
    "transfer": "Atea ireki baino lehen zalantzan ikusi duzu pazientea. Nola emango diozu hitza?",
    "model": "Beste zerbait galdetu nahi zenidan?",
    "alt": "Badago argitu gabe geratu den zerbait?"
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Nerea",
    "title": "Lanerako papera",
    "info": "Nerearen bertaratze-agiria prest dago. Agirian sarrera-ordua eta irteera-ordua ageri dira.",
    "story": 5,
    "steps": [
      {
        "line": "Medikuak esan dit hemen eskatzeko… Nola zen? Lanerako behar dut, gaur etorri naizela erakusteko.",
        "hint": "Lagundu izena aurkitzen, beste agiririk eskaini gabe.",
        "choices": [
          [
            "Bertaratze-agiria esan nahi duzu?",
            true,
            "Bai, horixe zen hitza."
          ],
          [
            "Emaitzen txostena jasotzera zatoz?",
            "Ez, lantokirako da.",
            "Zertarako behar duen esan dizu."
          ],
          [
            "Hurrengo hitzorduaren agiria, beharbada?",
            "Ez, gaurko kontua da.",
            "Gaur etorri dela adierazi behar du."
          ]
        ]
      },
      {
        "line": "Sartu naizen ordua bakarrik agertzen da?",
        "hint": "Begiratu nola dagoen prestatuta agiria.",
        "choices": [
          [
            "Biak ageri dira, sarrerakoa eta irteerakoa.",
            true,
            "Primeran, biak eskatu dizkidate."
          ],
          [
            "Bai, sarrerakoa bakarrik dago jasota.",
            "Eta irteerakoa nola erakutsiko dut?",
            "Oharrean bi ordu agertzen dira."
          ],
          [
            "Eguna bakarrik ageri da, ordurik gabe.",
            "Nire lankideari orduak eskatu dizkiote.",
            "Begiratu zer dioen agiriaren deskribapenak."
          ]
        ]
      },
      {
        "line": "Orain eraman dezaket ala gero itzuli behar dut?",
        "hint": "Esan prest dagoela eta argitu noiz jaso dezakeen.",
        "choices": [
          [
            "Prest dago. Oraintxe emango dizut.",
            true,
            "Eskerrik asko. Ai, medikuari beste gauza bat galdetzea ahaztu zait!"
          ],
          [
            "Bihar etorri beharko duzu bila.",
            "Gaur ez dago modurik?",
            "Ez asmatu bestelako eperik."
          ],
          [
            "Irteera-ordua jartzen dutenean jasoko duzu.",
            "Ez al dago dagoeneko jarrita?",
            "Bi orduak ageri dira eta agiria prest dago."
          ]
        ]
      }
    ],
    "phrase": "Oraintxe emango dizut.",
    "why": "«Oraintxe» erabilita, ez duela itxaron behar argitzen diozu.",
    "transfer": "Agiri bat oraindik prest ez dagoenean, zer esango duzu ordurik agindu gabe?",
    "model": "Oraindik ez dago prest. Galdetuko dut noiz egongo den.",
    "alt": "Begiratuko dut zer falta den."
  },
  {
    "area": "Lankideak",
    "role": "Harrerako langilea",
    "speaker": "June · Medikua",
    "title": "Korridorean, presaka",
    "info": "Nereak agiria jaso du. Zurekin ari den medikuari galdera bat egin nahi dio irten aurretik. Ez dizu esan zeri buruzkoa den.",
    "story": 5,
    "steps": [
      {
        "line": "Nerea hemen al dago oraindik? Agiriaren zain dago?",
        "hint": "Bereizi dagoeneko egin dena eta falta dena.",
        "choices": [
          [
            "Agiria badu. Zuri zerbait galdetu nahi dizu.",
            true,
            "Ados, oraindik hemen dago, orduan."
          ],
          [
            "Bai, zuk agiria sinatu arte itxaroten ari da.",
            "Ez al zioten eman harreran?",
            "Agiria jaso du. Beste eskaera bat du."
          ],
          [
            "Agiria hartu eta lanera joan da dagoeneko.",
            "Ez dago korridorean?",
            "Oraindik ez da zentrotik atera."
          ]
        ]
      },
      {
        "line": "Badakizu zeri buruz galdetu nahi didan?",
        "hint": "Argi utzi zer dakizun eta zer ez.",
        "choices": [
          [
            "Ez dit esan. Zurekin hitz egin nahi du.",
            true,
            "Ondo, berari galdetuko diot."
          ],
          [
            "Bai, agiriaren orduei buruz hitz egin nahi du.",
            "Hori esan dizu berak?",
            "Ez duzu gaiari buruzko daturik."
          ],
          [
            "Laneko txanda aldatu nahi duela esan dit.",
            "Niri ez dit hori aipatu.",
            "Ez asmatu eskatu ez duenik."
          ]
        ]
      },
      {
        "line": "Oraintxe aterako naiz. Esango diozu hemen itxaroteko?",
        "hint": "Itzuli harreralekura. Zer esango diozu Nereari?",
        "choices": [
          [
            "Nerea, medikua oraintxe aterako da. Itxaron hemen, mesedez.",
            true,
            "Ongi, hemen geratuko naiz."
          ],
          [
            "Nerea, medikuak etxera deituko dizu gero.",
            "Joan egin behar dut, orduan?",
            "Medikuak orain bertan hitz egingo du berarekin."
          ],
          [
            "Nerea, sartu kontsultara oraintxe bertan.",
            "Ez al zuen berak atera behar?",
            "«Aterako naiz» eta «sar zaitez» ez dira gauza bera."
          ]
        ],
        "speaker": "June · Medikua",
        "answerer": "Nerea",
        "info": "Junek mezua eman dizu. Harrerara itzulita, erantzun Nereari."
      }
    ],
    "phrase": "Ez dit esan. Zurekin hitz egin nahi du.",
    "why": "Batzuetan erantzunik zehatzena dakizunaren muga adieraztea da.",
    "transfer": "Arrazoia ez dakizu. Nola esango diozu erizainari pertsona bat haren zain dagoela?",
    "model": "Zurekin hitz egin nahi du. Ez dakit zergatik.",
    "alt": "Zure zain dago. Ez dit besterik esan."
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Mikel",
    "title": "Hor, eskua bukatzen den tokian",
    "info": "Mikel zurgina da. Ez daki nola izendatu min ematen dion tokia.",
    "story": 6,
    "steps": [
      {
        "line": "Hementxe daukat mina, erlojuaren uhala jartzen den tokian. Nola esaten zaio?",
        "hint": "Erabili Mikelen erreferentzia eta egiaztatu lekua.",
        "choices": [
          [
            "Eskumuturrean, hemen bertan?",
            true,
            "Bai, horixe!"
          ],
          [
            "Eskumuturretik gora, besaurrean?",
            "Ez, erlojua lotzen dudan tokian bertan.",
            "Zehaztu eskua eta besaurrea non elkartzen diren."
          ],
          [
            "Eskuaren erdian, ahurrean?",
            "Ez, eskua eta besoa elkartzen diren horretan.",
            "Eskua besaurrearekin lotzen duen atala da."
          ]
        ]
      },
      {
        "line": "Arkatza erabiltzen dudan aldean. A, baina zuk ez dakizu zein eskurekin idazten dudan!",
        "hint": "Eskatu aldea argitzeko.",
        "choices": [
          [
            "Zein eskurekin idazten duzu?",
            true,
            "Eskuinekoarekin."
          ],
          [
            "Eskuinean ala ezkerrean duzu mina?",
            true,
            "Eskuinean."
          ],
          [
            "Orduan, ezkerrean daukazu mina.",
            "Ez, eskuinarekin idazten dut.",
            "Ez dakizu oraindik zein eskurekin idazten duen."
          ]
        ]
      },
      {
        "line": "Lanean nabaritzen dut, baina zaila da azaltzea.",
        "hint": "Bilatu egun arrunt bateko adibide bat.",
        "choices": [
          [
            "Zein lanetan nabaritzen duzu gehien?",
            true,
            "Torlojuak estutzean. Bihurkina biratzen dudanean, justu."
          ],
          [
            "Zein ordutan bukatzen duzu lana?",
            "Ordutegia esan dezaket, baina mugimendua da kontua.",
            "Zer egiten ari den argitu nahi duzu."
          ],
          [
            "Egun osoan berdin nabaritzen duzu, ezta?",
            "Ez, lan jakin batzuetan bakarrik.",
            "Galdetu zein zereginetan gertatzen zaion."
          ]
        ],
        "variant": "Idaztean ez dit minik egiten. Lantegian, ordea, batzuetan bai."
      }
    ],
    "phrase": "Zein lanetan nabaritzen duzu gehien?",
    "why": "Zeregin zehatz batez galdetuta, errazagoa da adibide bat ematea.",
    "transfer": "Etxean mina noiz agertzen zaion argitu nahi duzu. Nola galdetuko diozu?",
    "model": "Zer egiten ari zarenean nabaritzen duzu?",
    "alt": "Etxeko zein lanetan nabaritzen duzu gehien?"
  },
  {
    "area": "Fisioterapia",
    "role": "Fisioterapeuta",
    "speaker": "Mikel",
    "title": "Bihurkina eskuan",
    "info": "Mikel eskuineko eskumuturrari buruz ari da. Mugimendua hitzez azaltzen lagunduko diozu.",
    "story": 6,
    "steps": [
      {
        "line": "Bihurkina hartzen dut, eta hor hasten da kontua.",
        "hint": "Bereizi tresnari heltzea eta tresna biratzea.",
        "choices": [
          [
            "Heltzean ala biratzean?",
            true,
            "Biratzean."
          ],
          [
            "Eskuineko eskuaz heltzean, beraz?",
            "Heldu bai, lasai asko. Gero dator koska.",
            "Bi ekintza daude. Eman biak aukeran."
          ],
          [
            "Zein mugimendutan, zehazki?",
            true,
            "Heltzean, ez. Biratzean hasten zait."
          ]
        ]
      },
      {
        "line": "Torlojua alde batera biratzean bakarrik. Beti nahasten ditut bi hitz horiek.",
        "hint": "Aurkako bi aditzak eman.",
        "choices": [
          [
            "Estutzean ala askatzean?",
            true,
            "Estutzean! Hori esan nahi nuen."
          ],
          [
            "Estutzean eta askatzean, bietan?",
            "Ez, noranzko bakarrean.",
            "«Eta» erabili ordez, eskaini bi aukerak «ala» erabiliz."
          ],
          [
            "Bihurkina sartu edo ateratzean?",
            "Biraren noranzkoaz ari naiz.",
            "Ez nahastu tresna jartzea eta torlojua biratzea."
          ]
        ]
      },
      {
        "line": "Ondo azaldu naiz? Ez naiz oso trebea honelakoak kontatzen.",
        "hint": "Itzuli entzundakoa bi xehetasun nagusiekin.",
        "choices": [
          [
            "Bai. Eskuin eskumuturrean, torlojuak estutzean.",
            true,
            "Horixe bera. Orain badakit nola esan."
          ],
          [
            "Bai. Eskuin eskumuturrean, torlojuak askatzean.",
            "Ez, kontrako mugimenduan.",
            "Biraren noranzkoa da hemen gakoa."
          ],
          [
            "Bai. Ezker eskumuturrean, torlojuak estutzean.",
            "Aldez aldatu didazu!",
            "Gogoratu zein eskurekin idazten duen."
          ]
        ]
      }
    ],
    "phrase": "Heltzean ala biratzean?",
    "why": "Bi aditz laburrekin mugimendua zehaztu dezakezu.",
    "transfer": "Pazienteak atearekin arazoa duela esan du. Bereizi bi mugimenduak.",
    "model": "Atea bultzatzean ala tiratzean?",
    "alt": "Zein da zailagoa, irekitzea ala ixtea?"
  },
  {
    "area": "Telefonoa",
    "role": "Harrerako langilea",
    "speaker": "Mikel",
    "title": "Aste honetakoa bakarrik",
    "info": "Mikelen fisioterapia · Asteazkenean 09:00etan eta ostiralean 09:00etan. Asteazkenean 15:30ean, 16:00etan eta 18:00etan daude tarteak.",
    "story": 6,
    "steps": [
      {
        "line": "Txanda aldatu didate asteazkenean. Ostiralean betiko moduan etor naiteke.",
        "hint": "Zehaztu zein saio mugitu nahi duen.",
        "choices": [
          [
            "Asteazkenekoa bakarrik aldatuko dugu?",
            true,
            "Bai, bestea bere horretan utzi."
          ],
          [
            "Biak arratsaldera pasatuko ditugu?",
            "Ostiralean ez dut aldaketarik behar.",
            "Ostiralekoak bere horretan jarraitu behar du."
          ],
          [
            "Ostiralekoa bere horretan utziko dugu, ezta?",
            true,
            "Bai, asteazkenekoa da aldatu behar dudana."
          ]
        ]
      },
      {
        "line": "Arratsaldeko bostetan ateratzen naiz lanetik. Handik aurrera izango al duzue tarterik?",
        "hint": "Tarte bakarra dago 17:00etatik aurrera.",
        "choices": [
          [
            "Seietan badugu lekua. Ondo datorkizu?",
            true,
            "Bai, seietan iritsiko naiz."
          ],
          [
            "Lauretan badugu tarte bat. Har dezakezu?",
            "Ordu horretan lanean egongo naiz.",
            "Lauretan oraindik ez da lanetik atera."
          ],
          [
            "Bostak puntuan jar dezakegu hitzordua.",
            "Ez naiz garaiz iritsiko, orduan ateratzen naiz.",
            "Behar duena bostak pasatutako tartea da."
          ]
        ]
      },
      {
        "line": "Esango dizkidazu biak, badaezpada? Boligrafoa hartu dut.",
        "hint": "Egiaztatu eguna eta ordua bi kasuetan.",
        "choices": [
          [
            "Asteazkenean seietan eta ostiralean goizeko bederatzietan.",
            true,
            "Primeran. Biak idatzi ditut."
          ],
          [
            "Asteazkenean eta ostiralean, bietan arratsaldeko seietan.",
            "Ostirala ere bai?",
            "Egun bakarra aldatu duzue."
          ],
          [
            "Asteazkenean bederatzietan eta ostiralean seietan.",
            "Ez al zen justu alderantziz?",
            "Asteazkena da arratsaldera aldatu dena."
          ]
        ]
      }
    ],
    "phrase": "Bestea bere horretan utziko dugu.",
    "why": "Aldaketarik ez duen hitzordua ere baieztatzea lagungarria da.",
    "transfer": "Bi kontsultetatik goizekoa bakarrik aldatu da. Nola argituko zenuke?",
    "model": "Arratsaldekoa lehengo orduan duzu.",
    "alt": "Goizekoa aldatu dugu. Bestea bere horretan geratu da."
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Fatima",
    "title": "Bi ahots mostradorean",
    "info": "Fatima alabarekin etorri da. Alaba galderak erantzuten hasi da, baina Fatimak hitza hartu nahi du.",
    "story": 7,
    "steps": [
      {
        "line": "Barkatu, nik neuk azalduko dizut hobeto.",
        "hint": "Eman hitza Fatimari berari.",
        "choices": [
          [
            "Bai, noski. Esadazu.",
            true,
            "Eskerrik asko."
          ],
          [
            "Entzuten dizut. Zertan lagunduko dizut?",
            true,
            "Begira, kontu bat da."
          ],
          [
            "Utzi alabari amaitzen eta gero argituko dugu.",
            "Nahiago nuke neuk hasieratik kontatu.",
            "Kontuan hartu nork eskatu duen hitza."
          ]
        ]
      },
      {
        "line": "Alaba nirekin etorri da, baina lehenengo bakarrik hitz egin nahi dut medikuarekin.",
        "hint": "Argitu zer nahi duen hasieran.",
        "choices": [
          [
            "Hasieran zu bakarrik sartuko zara, orduan?",
            true,
            "Bai, hori da."
          ],
          [
            "Alaba sartuko da lehenengo, ezta?",
            "Ez, ni lehenengo, bakarrik.",
            "Bi pertsonen ordena aldatu duzu."
          ],
          [
            "Alabak beste hitzordu bat behar du, beraz?",
            "Ez, laguntzera etorri da.",
            "Laguntzailea da, ez du hitzordurik eskatu."
          ]
        ],
        "variant": "Alaba kanpoan geratzea nahi nuke hasieran. Medikuari zerbait esan nahi diot neuk bakarrik."
      },
      {
        "line": "Amaieran, beharbada, berari ere sartzeko eskatuko diot.",
        "hint": "Ez bihurtu oraindik erabaki ez duena behin betiko erabaki.",
        "choices": [
          [
            "Ados. Gero zuk esango diguzu.",
            true,
            "Ederki. Horrela lasaiago nago."
          ],
          [
            "Orduan alaba amaieran sartuko dela esango dut.",
            "Oraindik ez dakit, beharbada esan dut.",
            "«Beharbada» entzunda, utzi aukera zabalik."
          ],
          [
            "Alaba etxera joan daitekeela ulertu dut.",
            "Ez, ondoan edukitzea nahi dut.",
            "Itxarotea eta alde egitea ez dira gauza bera."
          ]
        ]
      }
    ],
    "phrase": "Gero zuk esango diguzu.",
    "why": "Esaldi horrek erabakia hartzeko tartea uzten dio solaskideari.",
    "transfer": "Norbaitek ez daki laguntzailea barrura sartzea nahi duen. Nola erantzungo diozu?",
    "model": "Nahi duzunean esango didazu.",
    "alt": "Zuk erabaki noiz deituko diogun."
  },
  {
    "area": "Erizaintza",
    "role": "Erizaina",
    "speaker": "Fatima",
    "title": "Astiroago, mesedez",
    "info": "Medikuaren gelara joateko bidea azaldu diozu. Korridorearen amaieran, eskuinean, 8. gela dago.",
    "story": 7,
    "steps": [
      {
        "line": "Lehenengo zatia ulertu dizut. Gero azkarregi joan zara.",
        "hint": "Aurkitu zein puntutan galdu den.",
        "choices": [
          [
            "Nondik aurrera errepikatuko dizut?",
            true,
            "Korridorearen amaieratik, mesedez."
          ],
          [
            "Hasierako azalpena errepikatuko dizut, ados?",
            "Hasiera bai, gero galdu naiz.",
            "Hasiera ulertu du. Galdetu non behar duen laguntza."
          ],
          [
            "Non galdu duzu haria? Handik aurrera esango dizut astiroago.",
            true,
            "Korridorearen amaierara iritsi eta gero."
          ]
        ]
      },
      {
        "line": "Han ezkerrera esan duzu?",
        "hint": "Noranzkoa soilik argitu, esaldi labur batekin.",
        "choices": [
          [
            "Eskuinera, korridorearen amaieran.",
            true,
            "Eskuinera. Ongi."
          ],
          [
            "Bai, ezkerrera amaierara heltzean.",
            "Baina ateak eskuinean daude…",
            "Begiratu gelaren kokapena."
          ],
          [
            "Zortzigarren gela da, azkenekoa.",
            "Bai, baina zein aldetan?",
            "Zenbakia baino gehiago, noranzkoa behar du."
          ]
        ]
      },
      {
        "line": "Ea ondo jaso dudan. Aurrera, gero eskuinera eta zortzigarren gelara.",
        "hint": "Hiru xehetasunak zuzenak dira.",
        "choices": [
          [
            "Bai, horixe. Zortzigarrena, eskuinean.",
            true,
            "Eskerrik asko, orain aurkituko dut."
          ],
          [
            "Bai, baina zortzigarrenaren ondoko atean.",
            "Orduan ez da zortzigarrena?",
            "Ez gehitu beste aterik."
          ],
          [
            "Bai, baina korridorearen erdian jo eskuinera.",
            "Amaieran ala erdian?",
            "Amaierara arte jarraitu behar du."
          ]
        ]
      }
    ],
    "phrase": "Nondik aurrera errepikatuko dizut?",
    "why": "Aurretik ulertutakoari helduta, argibidea laburtu dezakezu.",
    "transfer": "Pertsona batek azken datua galdu du. Zer eskain diezaiokezu?",
    "model": "Azken zatia berriro esango dizut, astiroago.",
    "alt": "Zein datu falta zaizu?"
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Fatima",
    "title": "Orain bai, sartu dadila",
    "info": "Fatimak bakarrik hasi du kontsulta. Hurrengo hitzordua ostiralean izango da, goizeko 11:30ean.",
    "story": 7,
    "steps": [
      {
        "line": "Orain alaba sartzea gustatuko litzaidake. Deituko diozu?",
        "hint": "Galdetu zer azaldu nahi duen elkarrekin.",
        "choices": [
          [
            "Bai. Zer argitu nahi duzu alaba hemen dagoenean?",
            true,
            "Hurrengo hitzordua bakarrik."
          ],
          [
            "Gaur hitz egindako guztia kontatuko diot, orduan.",
            "Ez, kontu bakarra aipatu nahi dut.",
            "Laguntzailea sartzea eta dena partekatzea gauza desberdinak dira."
          ],
          [
            "Jakina. Zertaz hitz egingo dugu hirurok?",
            true,
            "Hurrengo hitzorduaz."
          ]
        ]
      },
      {
        "line": "Alaba hemen dago jada. Esango diguzu biei zer egunetan eta zer ordutan etorri behar dudan?",
        "hint": "Esan hurrengo hitzorduaren datuak.",
        "choices": [
          [
            "Ostiralean, goizeko hamaika eta erdietan.",
            true,
            "Ostiralean, ados."
          ],
          [
            "Ostegunean, goizeko hamaika eta erdietan.",
            "Ostirala zela uste nuen.",
            "«Osteguna» eta «ostirala» bereizi."
          ],
          [
            "Ostiralean, goizeko hamaikak eta laurdenetan.",
            "Hamaikak eta laurden ala hamaika eta erdi?",
            "11:30 da adostutako ordua."
          ]
        ]
      },
      {
        "line": "Idatziko didazu paper batean? Agendan jarriko dut gero.",
        "hint": "Jaso eskatutakoa, bi datuak batera.",
        "choices": [
          [
            "Bai, hemen duzu. Ostirala, 11:30.",
            true,
            "Hauxe behar nuen. Mila esker."
          ],
          [
            "Eguna bakarrik jarriko dizut, ordua badakizu eta.",
            "Ordua da gehien ahazten zaidana.",
            "Ziurtatu eguna eta ordua idatzita daudela."
          ],
          [
            "Alabari emango diot paper hori, ados?",
            "Neure agendarako nahi dut.",
            "Fatimak berak eskatu du."
          ]
        ]
      }
    ],
    "phrase": "Zer argitu nahi duzu alaba hemen dagoenean?",
    "why": "Galdetu zer gai landu elkarrekin, aurrez ezer erabaki gabe.",
    "transfer": "Laguntzailea orain sartu da. Nola emango diozu hitza berriro pazienteari?",
    "model": "Zer nahi duzu elkarrekin berrikustea?",
    "alt": "Zuk esan nondik hasiko garen."
  },
  {
    "area": "Telefonoa",
    "role": "Harrerako langilea",
    "speaker": "Unai",
    "title": "Farmaziatik deika",
    "info": "Unaik ezin izan du botika bat jaso. Berak entzundakoa jaso behar duzu mezuan.",
    "story": 8,
    "steps": [
      {
        "line": "Farmaziatik deitzen dut. Bi kutxa ditut etxean, berdintsuak. Batekin arazo bat dago.",
        "hint": "Argitu zein den, tratamenduari buruzko ondoriorik atera gabe.",
        "choices": [
          [
            "Zein kutxari buruz ari zara?",
            true,
            "Berdeari buruz."
          ],
          [
            "Biekin gertatu zaizu gauza bera, ezta?",
            "Ez, batekin bakarrik.",
            "Bi kutxa ditu, baina bakarra aipatu du."
          ],
          [
            "Urdina izango da, ezta?",
            "Ez, bestea.",
            "Kolorea ez dizu oraindik esan."
          ]
        ]
      },
      {
        "line": "Beste kutxa berde bat ere badut, ordea. Nola jakingo dugu zein den?",
        "hint": "Eskatu kutxan idatzita dagoena, ez asmatu izena.",
        "choices": [
          [
            "Irakurriko didazu kutxan ageri den izena?",
            true,
            "Bai, izena idatzita ekarri dut."
          ],
          [
            "Zer izen jartzen du etiketan?",
            true,
            "Oraintxe irakurriko dizut."
          ],
          [
            "Kolorearekin nahikoa izango dugu, ezta?",
            "Baditut beste kutxa berde batzuk ere.",
            "Kolorea bakarrik ez da nahikoa elkarrizketa honetan."
          ]
        ]
      },
      {
        "line": "Farmaziakoak «ez da ageri» esan dit. Ez dakit zergatik.",
        "hint": "Zehaztu zer nahi duen medikuarengandik.",
        "choices": [
          [
            "Errezeta berrikusteko eskatuko diot medikuari?",
            true,
            "Bai, mesedez. Hori jakin nahi nuke."
          ],
          [
            "Errezeta iraungi dela jarriko dut oharrean.",
            "Ez didate esan iraungi denik.",
            "«Ez da ageri» da entzun duena. Arrazoia argitzeke dago."
          ],
          [
            "Botika hori aldatu nahi duzula esango diot.",
            "Ez dut aldatzeko eskatu.",
            "Berrikustea eta aldatzea bereizi."
          ]
        ],
        "variant": "Izen hori eman diet farmazian ere. Errezeta ez dela ageri esan didate. Nola argitu dezaket?"
      }
    ],
    "phrase": "Irakurriko didazu kutxan ageri den izena?",
    "why": "«Ageri den» esanda, begien aurrean duen testura bideratzen duzu solaskidea.",
    "transfer": "Pazienteak bi gutun ditu. Nola bereiziko dituzu?",
    "model": "Zein data ageri da bakoitzean?",
    "alt": "Irakurriko didazu lehen lerroa?"
  },
  {
    "area": "Lankideak",
    "role": "Erizaina",
    "speaker": "Aritz · Medikua",
    "title": "Hitz bat soberan",
    "info": "Unaik medikuari errezeta berrikusteko eskatu dio. Farmazian esan diote ez dela ageri. Ostiral goizean har dezake deia, ordua zehaztu gabe.",
    "story": 8,
    "steps": [
      {
        "line": "«Errezeta iraungita». Horixe esan dio farmaziakoak?",
        "hint": "Ez bihurtu ustea gertakari.",
        "choices": [
          [
            "«Ez da ageri» esan diote. Ez dakigu zergatik.",
            true,
            "Kendu egingo dut «iraungita», orduan."
          ],
          [
            "Bai, horixe esan diote, iraungita dagoela.",
            "Hitzez hitz jarriko dut, beraz?",
            "Oharrean ez da iraungitzeari buruzko hitzik ageri."
          ],
          [
            "Ez. «Ez da ageri» esan diote, hitzez hitz.",
            true,
            "Orduan, ez dugu arrazoiaren berririk."
          ]
        ]
      },
      {
        "line": "Zer nahi du Unaik nik egitea?",
        "hint": "Gogoratu zer eskatu duen Unaik deitzean.",
        "choices": [
          [
            "Errezeta berrikusteko eskatu dizu.",
            true,
            "Ados, oharra badaukat."
          ],
          [
            "Errezeta berria prest duzula esan diot.",
            "Ez dut halakorik baieztatu.",
            "Eskaera bat ez da egindako lana."
          ],
          [
            "Botika aldatzeko eskatu dizu.",
            "Aldatu ala berrikusi?",
            "Errepikatu hark erabilitako aditza."
          ]
        ]
      },
      {
        "line": "Ostiralean goizez deitzeko tartea dut. Ordua jarri al diozue?",
        "hint": "Unaik ostiral goiza onartu du. Ez dago ordu zehatzik.",
        "choices": [
          [
            "Goiza adostu dugu, baina ordurik ez.",
            true,
            "Ederki, ostiral goizean deituko diot."
          ],
          [
            "Bai, goizeko bederatzietan deitzea adostu dugu.",
            "Non ageri da bederatzietan dela?",
            "Ez dago ordu zehatzik adostuta."
          ],
          [
            "Ez, ostiral goizean har dezake deia. Ordua zehazteko dago.",
            true,
            "Ondo, goizerako utziko dut oharra."
          ]
        ]
      }
    ],
    "phrase": "Goiza adostu dugu, baina ordurik ez.",
    "why": "Bi gauza bereizi ditzakezu esaldi bakarrean, «baina» erabilita.",
    "transfer": "Eguna badakizue. Tokia zehaztu gabe dago. Nola emango duzu mezua?",
    "model": "Eguna adostu dugu, baina lekua oraindik ez.",
    "alt": "Eguna badakigu. Tokia falta zaigu."
  },
  {
    "area": "Medikuntza",
    "role": "Familia-medikua",
    "speaker": "Unai",
    "title": "Zer geratu da argitzeko?",
    "info": "Ostiral goiza da. Unairekin telefonoz ari zara. Farmaziako oharra duzu aurrean.",
    "story": 8,
    "steps": [
      {
        "line": "Azkenean, zer dago idatzita nire mezuan? Ez dakit garbi azaldu nintzen.",
        "hint": "Irakurri jasotakoa, ondorio berririk atera gabe.",
        "choices": [
          [
            "Errezeta ez zela ageri esan zizuten farmazian. Hala da?",
            true,
            "Hala da, bai."
          ],
          [
            "Botika aldatu nahi zenuela jaso nuen.",
            "Ez, ez nuen aldaketarik eskatu.",
            "Mezua zer gertatu zen argitzeko zen."
          ],
          [
            "Farmazian botikarik ez zutela esan zenidan.",
            "Ez zuten hori esan, errezetaz ari ziren.",
            "Ez nahastu botikaren eta errezetaren inguruko informazioa."
          ]
        ]
      },
      {
        "line": "Ni ere nahastu naiz. Zer ez dakigu oraindik?",
        "hint": "Bereizi dakizuena eta falta dena.",
        "choices": [
          [
            "Oraindik ez dakigu zergatik ez zen ageri.",
            true,
            "Hori zen nire zalantza."
          ],
          [
            "Oraindik ez dakigu farmazian begiratu duten.",
            "Begiratu dute, horregatik deitu dizuet.",
            "Egiaztatuta dago farmazian zer erantzun zioten."
          ],
          [
            "Ez dakigu errezeta berrikusterik nahi duzun.",
            "Horixe eskatu nuen hasieran.",
            "Eskaera argi dago, arrazoia ez."
          ]
        ]
      },
      {
        "line": "Eta zer egingo duzu orain?",
        "hint": "Berrikusteko konpromisoa hartu duzu, emaitza aurreratu gabe.",
        "choices": [
          [
            "Oharra eta errezeta begiratuko ditut zurekin.",
            true,
            "Ondo, hemen daukat kutxa ere."
          ],
          [
            "Berria eskatu duzula jasoko dut oharrean.",
            "Lehendik neukanarekin zer gertatu den jakin nahi nuke.",
            "Ez du berria eskatu. Aurrekoaren berri jakin nahi du."
          ],
          [
            "Begiratu dezagun elkarrekin zer ageri den.",
            true,
            "Hori nahi nuen. Kutxa aurrean daukat."
          ]
        ]
      }
    ],
    "phrase": "Oraindik ez dakigu zergatik ez zen ageri.",
    "why": "«Oraindik» hitzak argitzeko dagoen zerbait adierazten du.",
    "transfer": "Ez dakizu zergatik aldatu den hitzordua. Zer esan dezakezu?",
    "model": "Ez dakit zergatik aldatu den. Begiratuko dut.",
    "alt": "Oraindik ez dakigu zergatik. Egiaztatu egingo dut."
  },
  {
    "area": "Telefonoa",
    "role": "Harrerako langilea",
    "speaker": "Ane",
    "title": "Deia eten da",
    "info": "Aneri deitu diozu. Eguneko bi hitzorduen berri eman diozun bitartean deia eten da. Analisia 08:45ean du eta kontsulta 16:30ean.",
    "story": 0,
    "steps": [
      {
        "line": "Barkatu, autobusa tunel batean sartu da eta erdia galdu dut.",
        "hint": "Galdetu zer entzun duen, datuak nahastu aurretik.",
        "choices": [
          [
            "Zer entzun duzu eten aurretik?",
            true,
            "Analisia zortziak eta laurdenean dudala uste dut."
          ],
          [
            "Zer ordu idatzi duzu analisirako?",
            true,
            "Goizeko zortziak eta laurdenean jarri dut."
          ],
          [
            "Arratsaldekoa ondo entzun duzu, ezta?",
            "Goizekoa ere ez daukat garbi.",
            "Lehenik jakin zer jaso duen."
          ]
        ]
      },
      {
        "line": "Ondo idatzi dut?",
        "hint": "Begiratu 08:45. Zenbat falta da bederatzietarako?",
        "choices": [
          [
            "Bai, zortziak eta laurdenean.",
            "Orduan 08:15ean utziko dut.",
            "Ordu erdiko aldea dago bi orduen artean."
          ],
          [
            "Bederatziak laurden gutxiagotan. 08:45ean.",
            true,
            "A, orain bai. 08:45 idatzi dut."
          ],
          [
            "Bederatziak eta laurdenean, lehen bezala.",
            "Baina aurreratu egin zidaten!",
            "09:15 zen lehengo ordua."
          ]
        ]
      },
      {
        "line": "Eta bestea? Ezin dut orain mezua ireki.",
        "hint": "Berretsi bigarren ordua.",
        "choices": [
          [
            "Arratsaldeko lau eta erdietan, lehengo orduan.",
            true,
            "Ederki, biak dauzkat."
          ],
          [
            "Arratsaldeko lauretan, ordu erdi lehenago.",
            "Biak aurreratu dizkidate?",
            "Analisia bakarrik mugitu da."
          ],
          [
            "Arratsaldeko bost eta erdietan.",
            "Ordubete geroago, orduan?",
            "16:30 adostu zenuten."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Zer entzun duzu eten aurretik?",
    "why": "Horrela jakin dezakezu zein datu falta den.",
    "transfer": "Deia moztu da helbidea esaten ari zinela. Nola jarraituko duzu?",
    "model": "Azkena zer entzun duzu?",
    "alt": "Kalea entzun duzu ala berriro esango dizut?"
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Joxe",
    "title": "Igogailua ez dabil",
    "info": "Igogailua matxuratuta dago. Joxek ez du eskailerarik igo nahi. Beheko solairuan beste igogailu bat dago, leiho handiaren ondoan.",
    "story": 1,
    "steps": [
      {
        "line": "Igogailuaren atean ohar bat dago. Eta orain nola igoko naiz?",
        "hint": "Azaldu zein aukera duen eskailerarik gabe.",
        "choices": [
          [
            "Beste igogailu bat dago solairu honetan.",
            true,
            "Eskerrak!"
          ],
          [
            "Lehen solairuan baduzu beste bat.",
            "Baina nola iritsiko naiz lehenengora?",
            "Beheko solairuan ere badu aukera."
          ],
          [
            "Aurreko igogailua hartu dezakezu oraindik.",
            "Atean «matxuratuta» jartzen du.",
            "Erreparatu oharrean dioenari."
          ]
        ]
      },
      {
        "line": "Non dago hori? Hemendik leiho handi bat ikusten dut.",
        "hint": "Erabili Joxek ikusi duen erreferentzia.",
        "choices": [
          [
            "Leiho horren ondoan daukazu.",
            true,
            "Ondo, badakit nora jo."
          ],
          [
            "Leihoa atzean utzi eta itzuli sarrerara.",
            "Handik nator, itxita dago.",
            "Erabili leihoa erreferentzia gisa."
          ],
          [
            "Leihoaren ondoko eskaileretatik igo.",
            "Nahiago nuke eskailerarik gabe.",
            "Eskailerak saihesteko eskatu dizu."
          ]
        ]
      },
      {
        "line": "Igotakoan, berriz, hamabigarren gelara?",
        "hint": "Gela ez da aldatu.",
        "choices": [
          [
            "Bai, lehen solairuko hamabigarrenera.",
            true,
            "Ondo. Leihoaren ondotik igoko naiz."
          ],
          [
            "Orain bigarren solairuko hamabigarrenera.",
            "Solairua ere aldatu dute?",
            "Igogailua aldatu da, ez solairua."
          ],
          [
            "Beheko solairuko lehenengora.",
            "Ez al nuen igo behar?",
            "Kontsulta goian dago."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Leiho horren ondoan daukazu.",
    "why": "Erabili besteak ikusten duen lekua bidea adierazteko.",
    "transfer": "Iturria ikusten du. Justu aurrean du ate zuzena. Nola esan?",
    "model": "Iturriaren parean duzu atea.",
    "alt": "Ikusten duzun iturri horren aurrean."
  },
  {
    "area": "Erizaintza",
    "role": "Erizaina",
    "speaker": "Miren",
    "title": "Korridorean galdezka",
    "info": "Miren korridorean dago. Ezagun bat hurbildu zaio eta zergatik etorri den galdetu dio. Mirenek zuri hitz egin nahi dizu.",
    "story": 2,
    "steps": [
      {
        "line": "Ez nuke hemen azaldu nahi…",
        "hint": "Eskaini toki lasaiago bat.",
        "choices": [
          [
            "Nahi duzu gelara sartzea, lasai hitz egiteko?",
            true,
            "Bai, mesedez."
          ],
          [
            "Etorri nirekin, barruan hitz egingo dugu.",
            true,
            "Eskertuko nizuke."
          ],
          [
            "Hemen bertan, isilago, ondo?",
            "Jendea dabil eta entzun egiten da.",
            "Tokia aldatu nahi du."
          ]
        ]
      },
      {
        "line": "Hobeto hemen. Lehen ez dizut esan zer den niretzat okerrena.",
        "hint": "Eman aukera berak azaltzeko.",
        "choices": [
          [
            "Zerk ematen dizu kezkarik handiena?",
            true,
            "Bilobarekin bakarrik nagoenean eskailerak jaisteak."
          ],
          [
            "Biloba eskaileretan erori da, orduan?",
            "Ez da ezer gertatu.",
            "Ez hartu beldurra gertatutako zerbait balitz bezala."
          ],
          [
            "Beti bakarrik zaudela esan nahi duzu?",
            "Ez, bilobarekin nagoenean gertatzen zait.",
            "Noiz kezkatzen den galdetu."
          ]
        ]
      },
      {
        "line": "Medikuari esan nahi diot, baina gero ahaztu egiten zait.",
        "hint": "Eskaini laguntza berak mezua prestatzeko.",
        "choices": [
          [
            "Elkarrekin idatziko dugu esan nahi diozuna?",
            true,
            "Bai, horrela kontsultan irakurriko diot."
          ],
          [
            "Bilobari esango diot gogorarazteko.",
            "Ez dut haurra kezkatu nahi.",
            "Mirenek berak azaldu nahi dio medikuari."
          ],
          [
            "Hurrengoan kontatuko didazu nola joan den.",
            "Eta gaur nola gogoratuko dut?",
            "Gaurko elkarrizketarako laguntza behar du."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Elkarrekin idatziko dugu?",
    "why": "Pazienteak berak aukeratu dezake zer esan.",
    "transfer": "Bi galdera ditu eta bat ahazteko beldur da.",
    "model": "Biak idatziko ditugu orri honetan?",
    "alt": "Zein jarri nahi duzu lehenengo?"
  },
  {
    "area": "Medikuntza",
    "role": "Pediatra",
    "speaker": "Oier",
    "title": "Nik bukatu nahi dut",
    "info": "Leire hasi da Oierren kontakizuna osatzen. Oierrek eskua altxatu du.",
    "story": 3,
    "steps": [
      {
        "line": "Ama, itxaron. Hori ez zen horrela izan…",
        "hint": "Itzuli hitza Oierri.",
        "choices": [
          [
            "Oier, zer gertatu zen zure ustez?",
            true,
            "Pilota ez zitzaidan besoan jo."
          ],
          [
            "Zuk kontatuko diguzu, Oier?",
            true,
            "Bai. Ez zidan pilotak jo."
          ],
          [
            "Leire, zer ikusi zenuen zuk patioan?",
            "Ama ez zegoen han!",
            "Oierrek berak bizi izan zuen."
          ]
        ]
      },
      {
        "line": "Nik bota nuen pilota. Orduan nabaritu nuen.",
        "hint": "Bereizi jaurtiketa eta kolpea.",
        "choices": [
          [
            "Pilota botatzean, beraz?",
            true,
            "Bai, eskua aurrera eraman nuenean."
          ],
          [
            "Pilota hartu zenuenean jo zintuen?",
            "Ez ninduen jo.",
            "Hark egin zuen mugimendua."
          ],
          [
            "Baloia jaso aurretik, orduan?",
            "Ez, jaurti nuenean.",
            "Kontuan hartu «orduan» zeri dagokion."
          ]
        ]
      },
      {
        "line": "Orain amak ere kontatu dezake etxean zer ikusi duen.",
        "hint": "Aldatu solaskidea eta argitu unea.",
        "choices": [
          [
            "Leire, etxera iritsi zenean zer nabaritu zenuen?",
            true,
            "Hori da, etxekoa amak daki."
          ],
          [
            "Leire, nork bota zuen pilota patioan?",
            "Nik! Esan dizut lehen.",
            "Amak etxekoa daki."
          ],
          [
            "Oier, eta amak zer esango du?",
            "Hemen dago, galdetu berari.",
            "Eman amari hitza."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Zuk kontatuko diguzu?",
    "why": "Haurrari bere hitzekin kontatzeko tartea ematen diozu.",
    "transfer": "Aitak hitza hartu du baina haurrak bere txanda eskatu du.",
    "model": "Bukatu nahi duzu, Ane?",
    "alt": "Lehenengo zuri entzungo dizut. Gero aitari."
  },
  {
    "area": "Telefonoa",
    "role": "Harrerako langilea",
    "speaker": "Koldo",
    "title": "Hitzordua atzeratuta",
    "info": "Koldok ostegunean 10:00etan du hitzordua. Itxarongelatik deitu dizu. Ia ordubeteko atzerapena dago. Ez dakizu zein ordutan sartuko den.",
    "story": 4,
    "steps": [
      {
        "line": "Ia ordubete daramat zain! Zenbat gehiago itxaron behar dut?",
        "hint": "Aitortu itxaronaldia eta azaldu dakizuna.",
        "choices": [
          [
            "Barkatu itxaronaldia. Ordubete inguruko atzerapena daramagu.",
            true,
            "Eta nire txanda?"
          ],
          [
            "Berehala sartuko zara, zu zara hurrengoa.",
            "Pantailan beste bi zenbaki daude.",
            "Ez dakizu nor den hurrengoa."
          ],
          [
            "Hitzordua hamaiketara aldatu dizute.",
            "Ez dut aldaketaren berririk jaso.",
            "Atzerapena eta hitzordu aldaketa bereizi."
          ]
        ]
      },
      {
        "line": "Hamaiketan sartuko naizela ziur esan diezadakezu?",
        "hint": "Ez eman ordu zehatzik egiaztatu gabe.",
        "choices": [
          [
            "Ez da inor sartuko eguerdira arte.",
            "Orduan alde egingo dut?",
            "Ez duzu horrelako berririk."
          ],
          [
            "Ezin dizut ordu zehatza esan. Galdetu egingo dut.",
            true,
            "Eskerrik asko."
          ],
          [
            "Bai, hamaiketan zehazki.",
            "Bost minutu falta dira. Seguru?",
            "Gutxi gorabeherako denbora da."
          ]
        ]
      },
      {
        "line": "Zain geratuko naiz. Berririk baduzu, abisatu, mesedez.",
        "hint": "Adostu nola jakinaraziko diozun.",
        "choices": [
          [
            "Berririk izan bezain laster deituko dizut.",
            true,
            "Ondo, mugikorra eskuan izango dut."
          ],
          [
            "Bihar deituko dizut hitzordua hartzeko.",
            "Baina gaur hemen geratuko naiz.",
            "Ez du beste hitzordurik eskatu."
          ],
          [
            "Ezeztapenaren mezua jasoko duzu.",
            "Ez dut bertan behera utzi nahi!",
            "Zain jarraitzea aukeratu du."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Ezin dizut ordu zehatza esan. Galdetu egingo dut.",
    "why": "Zehaztu zer dakizun eta zer egiaztatuko duzun.",
    "transfer": "Emaitza noiz iritsiko den galdetu dizute. Oraindik ez dakizu.",
    "model": "Oraindik ez dakit noiz. Begiratuko dut.",
    "alt": "Galdetu egingo dut eta berririk badut abisatuko dizut."
  },
  {
    "area": "Lankideak",
    "role": "Harrerako langilea",
    "speaker": "Ainhoa · Lankidea",
    "title": "Txanda aldaketa",
    "info": "Lana bukatzear zaude. Nerea agiria eskuan duela dago zain. Medikuak badaki galdera bat egin nahi diola eta harrerara aterako dela esan du.",
    "story": 5,
    "steps": [
      {
        "line": "Nerea agiriaren zain utzi didazu?",
        "hint": "Zehaztu zer dagoen eginda.",
        "choices": [
          [
            "Agiria badu. Medikuaren zain dago.",
            true,
            "A, ondo."
          ],
          [
            "Ez, agiria eman diot dagoeneko. Medikua falta da.",
            true,
            "Ulertuta."
          ],
          [
            "Bai, beste ale bat behar du.",
            "Bi agiri behar ditu, beraz?",
            "Agiria jaso du. Ez du besterik eskatu."
          ]
        ]
      },
      {
        "line": "Esan dizu zer galdetu nahi dion?",
        "hint": "Ez asmatu galderaren gaia.",
        "choices": [
          [
            "Agiriaren ordutegiaz izango da.",
            "Medikuari hori esango diot?",
            "Ez duzu gaia ezagutzen."
          ],
          [
            "Ez dit esan. Berari galdetu nahi dio zuzenean.",
            true,
            "Ados, ez diot berriro galdetuko."
          ],
          [
            "Baja eskatu behar diola uste dut.",
            "Hori ere idatziko dut?",
            "Bereizi ustea eta esandakoa."
          ]
        ]
      },
      {
        "line": "Medikuari abisatu behar diot oraindik?",
        "hint": "Eman hurrengo urratsaren berri.",
        "choices": [
          [
            "Badaki. Harrerara aterako dela esan dit.",
            true,
            "Ondo, hemen geratuko naiz Nerearekin."
          ],
          [
            "Bai, oraindik ez daki hemen dagoenik.",
            "Berriro joan beharko dut, orduan.",
            "Abisua emanda dago."
          ],
          [
            "Nerea etxera joan dela esan behar diozu.",
            "Baina hemen daukat aurrean.",
            "Nereak zentroan jarraitzen du."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Badaki. Harrerara aterako dela esan dit.",
    "why": "Txanda aldaketan argitu zer dagoen eginda eta zer falta den.",
    "transfer": "Erizainari oharra bidali diozu. Erantzuna falta da.",
    "model": "Oharra bidali diot. Ez dit oraindik erantzun.",
    "alt": "Abisua eman diot eta haren zain gaude."
  },
  {
    "area": "Fisioterapia",
    "role": "Fisioterapeuta",
    "speaker": "Mikel",
    "title": "Keinu bera, beste tresna bat",
    "info": "Mikelek azken saioan bihurkinaren adibidea eman zizun. Gaur eskuineko eskua du mahai gainean.",
    "story": 6,
    "steps": [
      {
        "line": "Gaur goizean berriro gertatu zait. Eta ez nengoen lanean.",
        "hint": "Eskatu beste adibidea.",
        "choices": [
          [
            "Zer egiten ari zinen une hartan?",
            true,
            "Etxeko atea ixten."
          ],
          [
            "Non gertatu zaizu? Zertan ari zinen?",
            true,
            "Etxean, atea ixten ari nintzela."
          ],
          [
            "Lantegian beste tresna batekin, ezta?",
            "Etxean izan da.",
            "Lanetik kanpo gertatu zaio."
          ]
        ]
      },
      {
        "line": "Giltza eskuan neukan.",
        "hint": "Bereizi giltzari heltzea eta eragitea.",
        "choices": [
          [
            "Giltzari heltzean ala sarrailan biratzean?",
            true,
            "Biratzean. Bihurkinarekin bezalaxe."
          ],
          [
            "Atea bultzatzean, beraz?",
            "Ez, giltzarekin ari nintzen.",
            "Giltzarekin zer egiten zuen galdetu."
          ],
          [
            "Giltza poltsikotik ateratzean?",
            "Geroago, sarrailan neukanean.",
            "Zehaztu biraketa."
          ]
        ]
      },
      {
        "line": "Zer idatziko duzu, bada?",
        "hint": "Laburbildu bi egoeren arteko lotura.",
        "choices": [
          [
            "Etxean ere nabaritu duzula, giltza biratzean.",
            true,
            "Horixe esan nahi nuen."
          ],
          [
            "Lanean bakarrik nabaritzen duzula.",
            "Gaur etxean ere bai.",
            "Gaurko adibidea gehitu."
          ],
          [
            "Giltzari heldu bezain laster gertatzen zaizula.",
            "Biratu arte ez dut nabaritzen.",
            "Heltzea eta biratzea bereizi."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Zer egiten ari zinen une hartan?",
    "why": "Galdera ireki batek adibide zehatzak ekar ditzake.",
    "transfer": "Pazienteak «berriro gertatu zait» esan dizu.",
    "model": "Zertan ari zinen orduan?",
    "alt": "Kontatuko didazu gaur nola gertatu zaizun?"
  },
  {
    "area": "Harrera",
    "role": "Harrerako langilea",
    "speaker": "Fatima",
    "title": "Bi paper desberdin",
    "info": "Fatimak paper bat dakar alabarekin. Ostiraleko 11:30eko hitzordua ageri da agendan. Lehengo orria ere ekarri du.",
    "story": 7,
    "steps": [
      {
        "line": "Bi paper ditut, eta bakoitzean ordu bat. Nahastu egin naiz.",
        "hint": "Galdetu zein paper duen aurrean.",
        "choices": [
          [
            "Irakurriko didazu bakoitzean jartzen duena?",
            true,
            "Hemen ostirala, 11:30. Bestean aurreko astelehena, 09:00."
          ],
          [
            "Bota ezazu eskuineko papera.",
            "Zergatik? Hau al da zaharra?",
            "Ez dakizu zein den."
          ],
          [
            "Alabak jakingo du zein den, ezta?",
            "Nik neuk ulertu nahi dut.",
            "Fatima ari zaizu galdezka."
          ]
        ]
      },
      {
        "line": "Zein daukat indarrean?",
        "hint": "Kontrastatu agendarekin.",
        "choices": [
          [
            "Ostiralekoa, goizeko hamaika eta erdietan.",
            true,
            "Ondo. Bestea lehengoa da, beraz."
          ],
          [
            "Astelehenekoa, goizeko bederatzietan.",
            "Aurreko astelehena pasa da, ordea.",
            "Agendan ostirala dago."
          ],
          [
            "Biak mantenduko ditugu.",
            "Bi aldiz etorri behar dut?",
            "Hitzordu bakarra dago indarrean."
          ]
        ]
      },
      {
        "line": "Zenbakiak txiki samarrak dira. Nabarmenduko didazu ordua?",
        "hint": "Erantzun eskatu dizunari.",
        "choices": [
          [
            "Bai, hemen idatziko dizut handiago. Ostirala, 11:30.",
            true,
            "Horrela ederki. Eskerrik asko."
          ],
          [
            "Alabari emango diot orria irakur diezazun.",
            "Nahiago dut neuk irakurri.",
            "Tamaina aldatzea eskatu dizu."
          ],
          [
            "Astelehenekoa azpimarratuko dut.",
            "Baina hori zen zaharra!",
            "Markatu indarrean dagoena."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Handiago idatziko dizut.",
    "why": "Egokitu informazioa jasotzeko modua pertsonak eskatutakoari.",
    "transfer": "Gelaren zenbakia ez du ondo ikusten.",
    "model": "Idatziko dizut zenbakia handiago?",
    "alt": "Hemen duzu, zenbaki handitan."
  },
  {
    "area": "Lankideak",
    "role": "Erizaina",
    "speaker": "Aritz · Medikua",
    "title": "Deitu dugu, baina…",
    "info": "Handik egun batzuetara, Aritzek berriro deitu dio Unairi goizean. Ez dio erantzun. Unaik gero deitu dizu, eta 12:00etatik aurrera libre egongo dela esan dizu.",
    "story": 8,
    "steps": [
      {
        "line": "Goizean saiatu naiz. Zurekin hitz egin du azkenean?",
        "hint": "Bereizi bi deiak.",
        "choices": [
          [
            "Bai, berak deitu du gero harrerara.",
            true,
            "Ondo, zer esan dizu?"
          ],
          [
            "Ez, ez dugu haren berririk izan.",
            "Orduan ez du berriz deitu?",
            "Harrerara deitu du geroago."
          ],
          [
            "Bai, zurekin hitz egin duela esan dit.",
            "Ez dut lortu berarekin hitz egitea.",
            "Ez du medikuaren deia hartu."
          ]
        ]
      },
      {
        "line": "Noiz har dezake telefonoa?",
        "hint": "Gogoratu «aurrera» hitza.",
        "choices": [
          [
            "Eguerdira arte bakarrik.",
            "Goizean saiatu behar dut, orduan?",
            "«Arte» eta «aurrera» alderantzizkoak dira."
          ],
          [
            "Eguerditik aurrera egongo da libre.",
            true,
            "Ondo, agendan begiratuko dut."
          ],
          [
            "Hamabiak baino lehen nahiago du.",
            "Orain deitzea nahi du?",
            "12:00etatik aurrera esan du."
          ]
        ]
      },
      {
        "line": "Hamabietan deituko diodala esan diozu?",
        "hint": "Bereizi noiz dagoen libre eta zer agindu diozun.",
        "choices": [
          [
            "Ez. Ordutik aurrera har dezakeela jaso dut, besterik ez.",
            true,
            "Ados, ordua zehaztu gabe dago."
          ],
          [
            "Bai, hamabietan puntuan geratu gara.",
            "Baina ez dut oraindik agenda begiratu.",
            "Oraindik ez dago ordurik adostuta."
          ],
          [
            "Ez, gaur ez diogula deituko esan diot.",
            "Gaurko aukera baztertu duzue?",
            "Ez da gaurko aukera baztertu."
          ]
        ]
      }
    ],
    "incident": true,
    "phrase": "Eguerditik aurrera egongo da libre.",
    "why": "«Aurrera» hitzak aukera noiz hasten den zehazten du.",
    "transfer": "14:00etan bukatzen du lana eta gero har dezake deia.",
    "model": "Ordu bietatik aurrera har dezake.",
    "alt": "Ordu biak pasatutakoan deitzeko eskatu du."
  }
];
