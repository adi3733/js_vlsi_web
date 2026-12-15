DSCH 3.8
VERSION 08-10-2026 10:31:11 PM
BB(-9,-20,149,75)
SYM  #tgate
BB(95,35,115,55)
TITLE 110 50  #tgate
MODEL 6000
PROP   2.4 1.2                                                                                                                                
REC(0,0,0,0, )
VIS 5
PIN(95,45,0.000,0.000)in
PIN(105,35,0.000,0.000)en
PIN(115,45,0.006,0.350)out
LIG(95,45,100,45)
LIG(105,35,105,45)
LIG(110,45,115,45)
LIG(100,50,100,40)
LIG(110,50,110,40)
LIG(100,50,110,40)
LIG(100,40,110,50)
VLG input in,en;
VLG output out;
VLG wire nEn;
VLG not  not1(nEn,en);
VLG nmos nmos1(out,in,en);
VLG pmos pmos1(out,in,nEn);
VLG endmodule
FSYM
SYM  #tgate
BB(95,0,115,20)
TITLE 110 15  #tgate
MODEL 6000
PROP   2.4 1.2                                                                                                                                
REC(0,0,0,0, )
VIS 5
PIN(95,10,0.000,0.000)in
PIN(105,0,0.000,0.000)en
PIN(115,10,0.006,0.350)out
LIG(95,10,100,10)
LIG(105,0,105,10)
LIG(110,10,115,10)
LIG(100,15,100,5)
LIG(110,15,110,5)
LIG(100,15,110,5)
LIG(100,5,110,15)
VLG input in,en;
VLG output out;
VLG wire nEn;
VLG not  not1(nEn,en);
VLG nmos nmos1(out,in,en);
VLG pmos pmos1(out,in,nEn);
VLG endmodule
FSYM
SYM  #button
BB(-9,26,0,34)
TITLE -5 30  #B
MODEL 59
PROP                                                                                                                                    
REC(-8,27,6,6,r)
VIS 1
PIN(0,30,0.000,0.000)B
LIG(-1,30,0,30)
LIG(-9,34,-9,26)
LIG(-1,34,-9,34)
LIG(-1,26,-1,34)
LIG(-9,26,-1,26)
LIG(-8,33,-8,27)
LIG(-2,33,-8,33)
LIG(-2,27,-2,33)
LIG(-8,27,-2,27)
FSYM
SYM  #button
BB(-9,1,0,9)
TITLE -5 5  #A
MODEL 59
PROP                                                                                                                                    
REC(-8,2,6,6,r)
VIS 1
PIN(0,5,0.000,0.000)A
LIG(-1,5,0,5)
LIG(-9,9,-9,1)
LIG(-1,9,-9,9)
LIG(-1,1,-1,9)
LIG(-9,1,-1,1)
LIG(-8,8,-8,2)
LIG(-2,8,-8,8)
LIG(-2,2,-2,8)
LIG(-8,2,-2,2)
FSYM
SYM  #button
BB(-9,56,0,64)
TITLE -5 60  #Sel
MODEL 59
PROP                                                                                                                                    
REC(-8,57,6,6,r)
VIS 1
PIN(0,60,0.000,0.000)Sel
LIG(-1,60,0,60)
LIG(-9,64,-9,56)
LIG(-1,64,-9,64)
LIG(-1,56,-1,64)
LIG(-9,56,-1,56)
LIG(-8,63,-8,57)
LIG(-2,63,-8,63)
LIG(-2,57,-2,63)
LIG(-8,57,-2,57)
FSYM
SYM  #light
BB(143,-20,149,-6)
TITLE 145 -6  #light1
MODEL 49
PROP                                                                                                                                    
REC(144,-19,4,4,r)
VIS 1
PIN(145,-5,0.000,0.000)out1
LIG(148,-14,148,-19)
LIG(148,-19,147,-20)
LIG(144,-19,144,-14)
LIG(147,-9,147,-12)
LIG(146,-9,149,-9)
LIG(146,-7,148,-9)
LIG(147,-7,149,-9)
LIG(143,-12,149,-12)
LIG(145,-12,145,-5)
LIG(143,-14,143,-12)
LIG(149,-14,143,-14)
LIG(149,-12,149,-14)
LIG(145,-20,144,-19)
LIG(147,-20,145,-20)
FSYM
SYM  #inv
BB(25,55,60,75)
TITLE 40 65  #inv_1
MODEL 101
PROP                                                                                                                                    
REC(0,0,0,0, )
VIS 0
PIN(25,65,0.000,0.000)in
PIN(60,65,0.003,0.140)out
LIG(25,65,35,65)
LIG(35,55,35,75)
LIG(35,55,50,65)
LIG(35,75,50,65)
LIG(52,65,52,65)
LIG(54,65,60,65)
VLG not not1(out,in);
FSYM
CNC(130 30)
CNC(15 60)
LIG(0,60,15,60)
LIG(15,60,15,65)
LIG(145,-5,145,30)
LIG(130,30,130,45)
LIG(15,65,25,65)
LIG(0,5,80,5)
LIG(80,5,80,10)
LIG(80,10,95,10)
LIG(0,30,80,30)
LIG(80,30,80,45)
LIG(80,45,95,45)
LIG(60,65,65,65)
LIG(65,65,65,-10)
LIG(65,-10,105,-10)
LIG(105,-10,105,0)
LIG(15,60,15,25)
LIG(15,25,105,25)
LIG(105,25,105,35)
LIG(115,10,130,10)
LIG(115,45,130,45)
LIG(130,10,130,30)
LIG(130,30,145,30)
TEXT 96 16  #TG1
TEXT 96 55  #TG2
FFIG D:\Collage\4.BE\Sem 7\Z.Exp\VLSI\PART B\2 1 Mux\Adi Try Transmission Gate\Mux Schematic (Using Transmission Gate).sch
