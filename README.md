# Blockchain-Based Public Tool and Equipment Rental Services

A comprehensive smart contract system for managing equipment rental operations on the Stacks blockchain. This system provides transparent, secure, and automated management of rental licensing, safety training, maintenance tracking, insurance compliance, and damage assessment.

## System Overview

The system consists of five interconnected smart contracts that handle different aspects of equipment rental operations:

1. **Equipment Licensing Contract** - Issues and manages rental business permits
2. **Safety Training Contract** - Verifies customer training certifications
3. **Maintenance Tracking Contract** - Monitors equipment maintenance and inspections
4. **Insurance Compliance Contract** - Ensures proper liability insurance coverage
5. **Damage Assessment Contract** - Manages fair damage evaluation and costs

## Features

### Equipment Licensing
- Issue rental business licenses
- Track license expiration and renewal
- Manage licensing fees and compliance
- Suspend or revoke licenses for violations

### Safety Training
- Register training programs and instructors
- Issue training certificates to customers
- Track certification expiration dates
- Verify training requirements for equipment types

### Maintenance Tracking
- Schedule and record maintenance activities
- Track equipment condition and safety status
- Generate maintenance reports and alerts
- Ensure compliance with safety regulations

### Insurance Compliance
- Monitor insurance policy status
- Track coverage amounts and expiration dates
- Verify minimum coverage requirements
- Generate compliance reports

### Damage Assessment
- Create damage reports with detailed assessments
- Calculate repair costs and liability
- Manage dispute resolution process
- Track payment and resolution status

## Installation

\`\`\`bash
# Clone the repository
git clone <repository-url>
cd equipment-rental-blockchain

# Install dependencies
npm install

# Initialize Clarinet project
clarinet check

# Run tests
npm test
\`\`\`

## Contract Architecture

Each contract is designed to be self-contained with clear interfaces and comprehensive error handling. The contracts use native Clarity data types and follow best practices for security and gas optimization.

## Testing

The system includes comprehensive test coverage using Vitest:
- Unit tests for all contract functions
- Integration tests for complex workflows
- Edge case and error condition testing
- Performance and gas optimization tests

## Security Considerations

- Input validation on all public functions
- Access control for administrative operations
- Protection against common attack vectors
- Comprehensive error handling and recovery

## Deployment

Contracts are configured for deployment on Stacks testnet and mainnet using Clarinet deployment plans.
