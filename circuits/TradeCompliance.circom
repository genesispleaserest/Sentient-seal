pragma circom 2.0.0;

include "../node_modules/circomlib/circuits/poseidon.circom";
include "../node_modules/circomlib/circuits/bitify.circom";
include "../node_modules/circomlib/circuits/comparators.circom";

template TradeCompliance() {
    // Private witness inputs (provided by prover; not public unless listed in `public`)
    signal input amount;
    signal input quotePrice;
    signal input execPrice;
    signal input maxAmount;
    signal input maxSlippageBps;

    // Public inputs
    signal input commit;
    signal input policyHashHi;
    signal input policyHashLo;

    component amountRange = Num2Bits(64);
    amountRange.in <== amount;

    component quotePriceRange = Num2Bits(64);
    quotePriceRange.in <== quotePrice;

    component execPriceRange = Num2Bits(64);
    execPriceRange.in <== execPrice;

    component maxAmountRange = Num2Bits(64);
    maxAmountRange.in <== maxAmount;

    component maxSlippageRange = Num2Bits(32);
    maxSlippageRange.in <== maxSlippageBps;

    signal maxAmountPlusOne;
    maxAmountPlusOne <== maxAmount + 1;

    component maxAmountPlusOneRange = Num2Bits(65);
    maxAmountPlusOneRange.in <== maxAmountPlusOne;

    component amountLessEq = LessThan(65);
    amountLessEq.in[0] <== amount;
    amountLessEq.in[1] <== maxAmountPlusOne;
    amountLessEq.out === 1;

    component execLessQuote = LessThan(64);
    execLessQuote.in[0] <== execPrice;
    execLessQuote.in[1] <== quotePrice;
    signal isExecLessQuote;
    isExecLessQuote <== execLessQuote.out;

    signal diffExecQuote;
    diffExecQuote <== execPrice - quotePrice;

    signal diffQuoteExec;
    diffQuoteExec <== quotePrice - execPrice;

    signal absDiffPartA;
    absDiffPartA <== (1 - isExecLessQuote) * diffExecQuote;

    signal absDiffPartB;
    absDiffPartB <== isExecLessQuote * diffQuoteExec;

    signal absDiff;
    absDiff <== absDiffPartA + absDiffPartB;

    component absDiffRange = Num2Bits(64);
    absDiffRange.in <== absDiff;

    signal lhs;
    lhs <== absDiff * 10000;

    signal rhs;
    rhs <== quotePrice * maxSlippageBps;

    component lhsRange = Num2Bits(128);
    lhsRange.in <== lhs;

    component rhsRange = Num2Bits(128);
    rhsRange.in <== rhs;

    signal rhsPlusOne;
    rhsPlusOne <== rhs + 1;

    component rhsPlusOneRange = Num2Bits(129);
    rhsPlusOneRange.in <== rhsPlusOne;

    component slippageLessEq = LessThan(129);
    slippageLessEq.in[0] <== lhs;
    slippageLessEq.in[1] <== rhsPlusOne;
    slippageLessEq.out === 1;

    component poseidon = Poseidon(5);
    poseidon.inputs[0] <== amount;
    poseidon.inputs[1] <== quotePrice;
    poseidon.inputs[2] <== execPrice;
    poseidon.inputs[3] <== maxAmount;
    poseidon.inputs[4] <== maxSlippageBps;

    signal expectedCommit;
    expectedCommit <== poseidon.out;
    expectedCommit === commit;

    signal policyHashHiEcho;
    policyHashHiEcho <== policyHashHi;

    signal policyHashLoEcho;
    policyHashLoEcho <== policyHashLo;

}

component main = TradeCompliance();
