// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IVerifier {
    function verifyProof(
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256[] calldata input
    ) external view returns (bool);
}

contract AttestationRegistry {
    struct Proof {
        uint256[2] a;
        uint256[2][2] b;
        uint256[2] c;
    }

    event ActionAttested(bytes32 indexed actionId, bytes32 commit, bytes32 policyHash, address indexed agent);

    IVerifier public immutable verifier;
    mapping(bytes32 => bool) public valid;

    constructor(IVerifier verifier_) {
        verifier = verifier_;
    }

    function attest(
        bytes32 actionId,
        bytes32 commit,
        bytes32 policyHash,
        Proof calldata proof,
        uint256[3] calldata publicSignals
    ) external returns (bool) {
        require(!valid[actionId], "Registry: action already attested");

        uint256 commitmentInput = publicSignals[0];
        uint256 policyHi = publicSignals[1];
        uint256 policyLo = publicSignals[2];

        require(commitmentInput == uint256(commit), "Registry: commit mismatch");

        uint256 policyHashValue = uint256(policyHash);
        uint256 expectedHi = policyHashValue >> 128;
        uint256 expectedLo = policyHashValue & ((uint256(1) << 128) - 1);

        require(policyHi == expectedHi, "Registry: policy hi mismatch");
        require(policyLo == expectedLo, "Registry: policy lo mismatch");

        uint256[] memory inputs = new uint256[](3);
        inputs[0] = commitmentInput;
        inputs[1] = policyHi;
        inputs[2] = policyLo;

        bool validProof = verifier.verifyProof(proof.a, proof.b, proof.c, inputs);
        require(validProof, "Registry: invalid proof");

        valid[actionId] = true;

        emit ActionAttested(actionId, commit, policyHash, msg.sender);
        return true;
    }
}
