// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "./TokenVaultV1.sol";

contract TokenVaultV2 is TokenVaultV1 {

    // ------------------- NEW STORAGE (APPEND ONLY) -------------------

    uint256 public yieldRate; // basis points
    mapping(address => uint256) public lastClaimTime;
    bool public depositsPaused;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    uint256[47] private __gap; // adjusted gap (50 - 3 new vars)

    // ------------------- NEW FUNCTIONS -------------------

    function setYieldRate(uint256 _rate)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        yieldRate = _rate;
    }

    function getYieldRate() external view returns (uint256) {
        return yieldRate;
    }

    function pauseDeposits() external onlyRole(PAUSER_ROLE) {
        depositsPaused = true;
    }

    function unpauseDeposits() external onlyRole(PAUSER_ROLE) {
        depositsPaused = false;
    }

    function isDepositsPaused() external view returns (bool) {
        return depositsPaused;
    }

    function deposit(uint256 amount) public override nonReentrant {
        require(!depositsPaused, "Deposits paused");
        super.deposit(amount);
    }

    function claimYield() external nonReentrant {
        uint256 userBalance = balances[msg.sender];
        require(userBalance > 0, "No balance");

        uint256 timeElapsed = block.timestamp - lastClaimTime[msg.sender];

        uint256 reward =
            (userBalance * yieldRate * timeElapsed) /
            (365 days * 10000);

        require(reward > 0, "No yield");

        lastClaimTime[msg.sender] = block.timestamp;

        totalDeposits += reward;
        balances[msg.sender] += reward;
    }

    function getUserYield(address user)
        external
        view
        returns (uint256)
    {
        uint256 userBalance = balances[user];
        uint256 timeElapsed = block.timestamp - lastClaimTime[user];

        return
            (userBalance * yieldRate * timeElapsed) /
            (365 days * 10000);
    }

    function getImplementationVersion()
    external
    pure
    virtual
    override
    returns (string memory)
{
    return "V2";
}

}
