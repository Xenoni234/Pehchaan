import { useState, useEffect } from "react"
import { useOutletContext } from "react-router-dom"
import { Icon, Badge } from "../../components/AppUI"
import { WorkerContextType } from "../../layouts/WorkerLayout"
import { skillService, WorkerSkill } from "../../data/services/skillService"

export default function SkillsCertificates() {
  const { setModal, dataVersion } = useOutletContext<WorkerContextType>()

  const [skills, setSkills] = useState<WorkerSkill[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const fetchSkills = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await skillService.getMySkills()
        if (mounted) {
          setSkills(response.skills)
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || "Failed to load skills.")
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }
    fetchSkills()
    return () => { mounted = false }
  }, [dataVersion])

  if (loading) {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center", color: "#666" }}>
        <p>Loading skills...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="panel" style={{ padding: "40px", textAlign: "center", color: "#d93025" }}>
        <Icon name="close" size={24} />
        <p>{error}</p>
      </div>
    )
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">MY WORKER WORKSPACE</span>
          <h1>Skills & certificates</h1>
          <p>Your skills deserve to be seen and recognised.</p>
        </div>
      </div>
      <div className="feature-grid">
        {skills.map((skill) => (
          <section className="panel feature-card" key={skill.id}>
            <span className="stat-icon orange">
              <Icon name="skill" size={24} />
            </span>
            <h2>{skill.skillName}</h2>
            <p>{skill.description}</p>
            {skill.verificationStatus === "VERIFIED" ? (
              <Badge>Verified skill</Badge>
            ) : (
              <Badge>Verification {skill.verificationStatus.toLowerCase()}</Badge>
            )}
            <div className="feature-foot">
              Proficiency: {skill.proficiencyLevel.charAt(0) + skill.proficiencyLevel.slice(1).toLowerCase()}
            </div>
          </section>
        ))}
        {skills.length === 0 && (
          <div className="panel" style={{ padding: "40px", textAlign: "center", color: "#666", gridColumn: "1 / -1" }}>
            <Icon name="skill" size={24} />
            <p>No skills have been added to your Pehchaan profile yet.</p>
          </div>
        )}
        <section className="panel feature-card">
          <Icon name="plus" size={24} />
          <h2>Grow your skill profile</h2>
          <p>
            Have another skill? Request verification from your contractor.
          </p>
          <button
            className="secondary-button"
            onClick={() => setModal("Add a skill")}
          >
            Add a skill
          </button>
        </section>
      </div>
    </>
  )
}
