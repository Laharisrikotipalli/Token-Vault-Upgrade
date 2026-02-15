// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "./TokenVaultV2.sol";

contract TokenVaultV3 is TokenVaultV2 {

    // ---------------- NEW STORAGE (APPEND ONLY) ----------------

    uint256 public withdrawalDelay; // seconds

    struct WithdrawalRequest {
        uint256 amount;
        uint256 requestTime;
    }

    mapping(address => WithdrawalRequest) public withdrawalRequests;

    uint256[45] private __gap; // adjust remaining gap

    // ---------------- NEW FUNCTIONS ----------------

    function setWithdrawalDelay(uint256 _delay)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        withdrawalDelay = _delay;
    }

    function getWithdrawalDelay() external view returns (uint256) {
        return withdrawalDelay;
    }

    function requestWithdrawal(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");

        withdrawalRequests[msg.sender] = WithdrawalRequest({
            amount: amount,
            requestTime: block.timestamp
        });
    }

    function executeWithdrawal() external nonReentrant {
        WithdrawalRequest memory request = withdrawalRequests[msg.sender];

        require(request.amount > 0, "No pending request");
        require(
            block.timestamp >= request.requestTime + withdrawalDelay,
            "Delay not passed"
        );

        balances[msg.sender] -= request.amount;
        totalDeposits -= request.amount;

        delete withdrawalRequests[msg.sender];

        require(token.transfer(msg.sender, request.amount), "Transfer failed");
    }

    function emergencyWithdraw() external nonReentrant {
        uint256 userBalance = balances[msg.sender];
        require(userBalance > 0, "No balance");

        balances[msg.sender] = 0;
        totalDeposits -= userBalance;

        delete withdrawalRequests[msg.sender];

        require(token.transfer(msg.sender, userBalance), "Transfer failed");
    }

    function getWithdrawalRequest(address user)
        external
        view
        returns (uint256 amount, uint256 requestTime)
    {
        WithdrawalRequest memory request = withdrawalRequests[user];
        return (request.amount, request.requestTime);
    }

    function getImplementationVersion()
        external
        pure
        override
        returns (string memory)
    {
        return "V3";
    }
}
