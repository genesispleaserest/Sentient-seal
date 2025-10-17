pragma circom 2.0.0;

template A() {
    signal input a;
    signal input b;
    signal output c;
    c <== a * b;
}

component main = A();
public [a];

