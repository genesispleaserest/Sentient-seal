// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import { Verifier } from "../src/Verifier.sol";
import { AttestationRegistry } from "../src/AttestationRegistry.sol";

contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerKey);

        Verifier verifier = new Verifier();
        AttestationRegistry registry = new AttestationRegistry(verifier);

        vm.stopBroadcast();

        console2.log("VERIFIER_ADDR", address(verifier));
        console2.log("REGISTRY_ADDR", address(registry));
    }
}
