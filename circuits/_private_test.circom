pragma circom 2.0.0;

template A() {
    private signal input w;
    signal input pub;
    signal output c;
    c <== w + pub;
}

component main = A();

