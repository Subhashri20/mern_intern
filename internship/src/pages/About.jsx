import Count from '@/hooks/Count'
import Parent from '@/components/Parent'
import SendMessage from '@/services/SendMessage'  
import { StudentContext } from '@/StudentContext'

const About = () => {
  return (
    <div>
      <SendMessage />

      <StudentContext.Provider value="Subha">
        <Parent />
      </StudentContext.Provider>

      <Count />
    </div>
  )
}

export default About