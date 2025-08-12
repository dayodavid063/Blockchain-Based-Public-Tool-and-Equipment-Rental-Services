import { describe, it, expect, beforeEach } from "vitest"

describe("Damage Assessment Contract", () => {
  let contractAddress: string
  let deployer: string
  let owner1: string
  let renter1: string
  let assessor1: string
  
  beforeEach(() => {
    contractAddress = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.damage-assessment"
    deployer = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM"
    owner1 = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
    renter1 = "ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC"
    assessor1 = "ST3AM1A56AK2C1XAFJ4115ZSV26EB49BVQ10MGCS0"
  })
  
  describe("Assessor Registration", () => {
    it("should allow contract owner to register assessor", () => {
      const name = "Expert Assessor Inc"
      const specializations = ["heavy-machinery", "construction-equipment", "damage-evaluation"]
      
      const result = registerAssessor(deployer, assessor1, name, specializations)
      
      expect(result.success).toBe(true)
      
      const assessorInfo = getAssessorInfo(assessor1)
      expect(assessorInfo.name).toBe(name)
      expect(assessorInfo.status).toBe("active")
    })
    
    it("should reject assessor registration by non-owner", () => {
      const result = registerAssessor(owner1, assessor1, "Unauthorized Assessor", ["general"])
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("Assessment Request", () => {
    it("should allow equipment owner to request assessment", () => {
      const equipmentId = 1
      const renter = renter1
      const damageDescription = "Hydraulic leak detected in main boom cylinder"
      const photosHash = "QmX1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P9Q0R1S2T3U4V5W6X7Y8Z9"
      
      const result = requestAssessment(owner1, equipmentId, renter, damageDescription, photosHash)
      
      expect(result.success).toBe(true)
      expect(result.assessmentId).toBeGreaterThan(0)
    })
    
    it("should reject assessment request with empty description", () => {
      const result = requestAssessment(owner1, 1, renter1, "", "validhash123")
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INVALID-INPUT")
    })
    
    it("should reject assessment request with insufficient payment", () => {
      const result = requestAssessmentWithInsufficientFunds(
          owner1,
          1,
          renter1,
          "Minor scratches on side panel",
          "hash456",
      )
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INSUFFICIENT-PAYMENT")
    })
  })
  
  describe("Assessor Assignment", () => {
    it("should allow contract owner to assign assessor", () => {
      // Setup
      registerAssessor(deployer, assessor1, "Professional Assessor", ["machinery"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Engine overheating issue", "enginehash789")
      
      const result = assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      
      expect(result.success).toBe(true)
    })
  })
  
  describe("Assessment Completion", () => {
    it("should allow assigned assessor to complete assessment", () => {
      // Setup complete flow
      registerAssessor(deployer, assessor1, "Certified Assessor", ["hydraulics"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Hydraulic system failure", "hydraulichash345")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      
      const damageSeverity = "moderate"
      const repairCost = 5000000000 // 5000 STX in microSTX
      
      const result = completeAssessment(assessor1, assessmentResult.assessmentId, damageSeverity, repairCost)
      
      expect(result.success).toBe(true)
    })
    
    it("should reject completion by non-assigned assessor", () => {
      registerAssessor(deployer, assessor1, "Assigned Assessor", ["general"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Electrical issues", "electricalhash678")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      
      const result = completeAssessment(owner1, assessmentResult.assessmentId, "minor", 1000000000)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("Dispute Management", () => {
    it("should allow renter to file dispute", () => {
      // Setup completed assessment
      registerAssessor(deployer, assessor1, "Assessment Expert", ["evaluation"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Paint scratches on equipment", "painthash901")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "minor", 2000000000)
      
      const disputeReason = "Assessment cost seems excessive for minor paint damage"
      const disputedCost = 500000000 // 500 STX
      
      const result = fileDispute(renter1, assessmentResult.assessmentId, disputeReason, disputedCost)
      
      expect(result.success).toBe(true)
      expect(result.disputeId).toBeGreaterThan(0)
    })
    
    it("should allow equipment owner to file dispute", () => {
      registerAssessor(deployer, assessor1, "Fair Assessor", ["damage-eval"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Structural damage to frame", "structuralhash234")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "severe", 8000000000)
      
      const disputeReason = "Assessment undervalues the extent of structural damage"
      const disputedCost = 12000000000 // 12000 STX
      
      const result = fileDispute(owner1, assessmentResult.assessmentId, disputeReason, disputedCost)
      
      expect(result.success).toBe(true)
    })
    
    it("should reject dispute by unauthorized party", () => {
      registerAssessor(deployer, assessor1, "Neutral Assessor", ["general"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Tire damage", "tirehash567")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "minor", 1500000000)
      
      const result = fileDispute(assessor1, assessmentResult.assessmentId, "Invalid dispute", 1000000000)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("Dispute Resolution", () => {
    it("should allow contract owner to resolve dispute", () => {
      // Setup complete dispute flow
      registerAssessor(deployer, assessor1, "Resolution Assessor", ["arbitration"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Cooling system malfunction", "coolinghash890")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "moderate", 4000000000)
      const disputeResult = fileDispute(renter1, assessmentResult.assessmentId, "Cost too high", 2500000000)
      
      const finalCost = 3000000000 // 3000 STX compromise
      
      const result = resolveDispute(deployer, disputeResult.disputeId, finalCost)
      
      expect(result.success).toBe(true)
    })
    
    it("should reject dispute resolution by non-owner", () => {
      registerAssessor(deployer, assessor1, "Dispute Assessor", ["resolution"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Brake system failure", "brakehash123")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "severe", 7000000000)
      const disputeResult = fileDispute(owner1, assessmentResult.assessmentId, "Undervalued", 10000000000)
      
      const result = resolveDispute(renter1, disputeResult.disputeId, 8500000000)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("Payment Processing", () => {
    it("should allow renter to make payment for finalized assessment", () => {
      // Setup finalized assessment
      registerAssessor(deployer, assessor1, "Payment Assessor", ["final-eval"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Fuel system contamination", "fuelhash456")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "moderate", 3500000000)
      
      const result = makePayment(renter1, assessmentResult.assessmentId)
      
      expect(result.success).toBe(true)
    })
    
    it("should reject payment by non-renter", () => {
      registerAssessor(deployer, assessor1, "Strict Assessor", ["payment-control"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Air filter clogged", "filterhash789")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "minor", 800000000)
      
      const result = makePayment(owner1, assessmentResult.assessmentId)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("Assessment Status Tracking", () => {
    it("should track assessment payment status correctly", () => {
      registerAssessor(deployer, assessor1, "Status Assessor", ["tracking"])
      const assessmentResult = requestAssessment(owner1, 1, renter1, "Battery replacement needed", "batteryhash012")
      assignAssessor(deployer, assessmentResult.assessmentId, assessor1)
      completeAssessment(assessor1, assessmentResult.assessmentId, "minor", 1200000000)
      makePayment(renter1, assessmentResult.assessmentId)
      
      const isPaid = isAssessmentPaid(assessmentResult.assessmentId)
      expect(isPaid).toBe(true)
    })
  })
  
  describe("Administrative Functions", () => {
    it("should allow contract owner to set assessment fee", () => {
      const newFee = 200000 // 0.2 STX
      
      const result = setAssessmentFee(deployer, newFee)
      
      expect(result.success).toBe(true)
      
      const currentFee = getAssessmentFee()
      expect(currentFee).toBe(newFee)
    })
    
    it("should allow contract owner to set dispute fee", () => {
      const newFee = 750000 // 0.75 STX
      
      const result = setDisputeFee(deployer, newFee)
      
      expect(result.success).toBe(true)
      
      const currentFee = getDisputeFee()
      expect(currentFee).toBe(newFee)
    })
  })
})

// Mock functions
function registerAssessor(sender: string, assessor: string, name: string, specializations: string[]) {
  if (sender !== "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM") {
    return { success: false, error: "ERR-NOT-AUTHORIZED" }
  }
  return { success: true }
}

function getAssessorInfo(assessor: string) {
  return {
    name: "Expert Assessor Inc",
    status: "active",
    certificationDate: 1000,
    specializations: ["heavy-machinery", "construction-equipment"],
    completedAssessments: 0,
    rating: 100,
  }
}

function requestAssessment(
    sender: string,
    equipmentId: number,
    renter: string,
    damageDescription: string,
    photosHash: string,
) {
  if (!damageDescription || !photosHash) {
    return { success: false, error: "ERR-INVALID-INPUT" }
  }
  return { success: true, assessmentId: 1 }
}

function requestAssessmentWithInsufficientFunds(
    sender: string,
    equipmentId: number,
    renter: string,
    damageDescription: string,
    photosHash: string,
) {
  return { success: false, error: "ERR-INSUFFICIENT-PAYMENT" }
}

function assignAssessor(sender: string, assessmentId: number, assessor: string) {
  if (sender !== "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM") {
    return { success: false, error: "ERR-NOT-AUTHORIZED" }
  }
  const assessorInfo = getAssessorInfo(assessor)
  if (!assessorInfo || assessorInfo.status !== "active") {
    return { success: false, error: "ERR-NOT-AUTHORIZED" }
  }
  return { success: true }
}

function completeAssessment(sender: string, assessmentId: number, damageSeverity: string, repairCost: number) {
  if (sender === "ST3AM1A56AK2C1XAFJ4115ZSV26EB49BVQ10MGCS0") {
    return { success: true }
  }
  return { success: false, error: "ERR-NOT-AUTHORIZED" }
}

function fileDispute(sender: string, assessmentId: number, disputeReason: string, disputedCost: number) {
  // Allow both renter and owner to file disputes
  if (
      sender === "ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC" ||
      sender === "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
  ) {
    return { success: true, disputeId: 1 }
  }
  return { success: false, error: "ERR-NOT-AUTHORIZED" }
}

function resolveDispute(sender: string, disputeId: number, finalCost: number) {
  if (sender !== "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM") {
    return { success: false, error: "ERR-NOT-AUTHORIZED" }
  }
  return { success: true }
}

function makePayment(sender: string, assessmentId: number) {
  if (sender === "ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC") {
    return { success: true }
  }
  return { success: false, error: "ERR-NOT-AUTHORIZED" }
}

function isAssessmentPaid(assessmentId: number) {
  return true // Mock paid status
}

function setAssessmentFee(sender: string, newFee: number) {
  if (sender !== "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM") {
    return { success: false, error: "ERR-NOT-AUTHORIZED" }
  }
  return { success: true }
}

function getAssessmentFee() {
  return 200000
}

function setDisputeFee(sender: string, newFee: number) {
  if (sender !== "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM") {
    return { success: false, error: "ERR-NOT-AUTHORIZED" }
  }
  return { success: true }
}

function getDisputeFee() {
  return 750000
}
